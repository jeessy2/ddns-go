package util

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/http"
	"time"
)

func getLocalAddrFromInterfaceByNetwork(ifaceName, network string) (string, error) {
	iface, err := net.InterfaceByName(ifaceName)
	if err != nil {
		return "", fmt.Errorf("interface %s not found: %v", ifaceName, err)
	}
	addrs, err := InterfaceAddrs(iface)
	if err != nil {
		return "", fmt.Errorf("get interface %s addresses failed: %v", ifaceName, err)
	}

	hasGlobalUnicast := false
	for _, addr := range addrs {
		ipNet, ok := addr.(*net.IPNet)
		if !ok || !ipNet.IP.IsGlobalUnicast() {
			continue
		}
		hasGlobalUnicast = true
		if isIPMatchedNetwork(ipNet.IP, network) {
			return ipNet.IP.String(), nil
		}
	}
	if hasGlobalUnicast && (network == "tcp4" || network == "tcp6") {
		return "", fmt.Errorf("interface %s has no usable %s address", ifaceName, network)
	}
	return "", fmt.Errorf("interface %s has no usable global-unicast address", ifaceName)
}

func isIPMatchedNetwork(ip net.IP, network string) bool {
	switch network {
	case "tcp4":
		return ip.To4() != nil
	case "tcp6":
		return ip.To16() != nil && ip.To4() == nil
	default:
		return true
	}
}

func localTCPAddr(ip net.IP, network, ifaceName string) *net.TCPAddr {
	addr := &net.TCPAddr{IP: ip}
	if network == "tcp6" && ifaceName != "" {
		addr.Zone = ifaceName
	}
	return addr
}

var dialer = &net.Dialer{
	Timeout:   30 * time.Second,
	KeepAlive: 30 * time.Second,
}

// newHTTPDialer creates a dialer that preserves the custom DNS resolver set by SetDNS.
func newHTTPDialer(localAddr *net.TCPAddr) *net.Dialer {
	return &net.Dialer{
		Timeout:   30 * time.Second,
		KeepAlive: 30 * time.Second,
		LocalAddr: localAddr,
		Resolver:  dialer.Resolver,
	}
}

var defaultTransport = &http.Transport{
	// from http.DefaultTransport
	Proxy: http.ProxyFromEnvironment,
	DialContext: func(ctx context.Context, network, address string) (net.Conn, error) {
		return dialer.DialContext(ctx, network, address)
	},
	ForceAttemptHTTP2:     true,
	MaxIdleConns:          100,
	IdleConnTimeout:       90 * time.Second,
	TLSHandshakeTimeout:   10 * time.Second,
	ExpectContinueTimeout: 1 * time.Second,
}

// insecureSkipVerify 全局TLS验证跳过标志
var insecureSkipVerify bool

// CreateHTTPClient Create Default HTTP Client
func CreateHTTPClient() *http.Client {
	return &http.Client{
		Timeout:   30 * time.Second,
		Transport: defaultTransport,
	}
}

// getLocalAddrsFromInterface 根据网卡名称获取第一个IPv4和第一个IPv6的全局单播地址, 没有的地址族返回nil
func getLocalAddrsFromInterface(ifaceName string) (ipv4, ipv6 net.IP, err error) {
	iface, err := net.InterfaceByName(ifaceName)
	if err != nil {
		return nil, nil, fmt.Errorf("找不到网卡 %s: %v", ifaceName, err)
	}
	addrs, err := InterfaceAddrs(iface)
	if err != nil {
		return nil, nil, fmt.Errorf("获取网卡 %s 地址失败: %v", ifaceName, err)
	}
	for _, addr := range addrs {
		ipNet, ok := addr.(*net.IPNet)
		if !ok || !ipNet.IP.IsGlobalUnicast() {
			continue
		}
		if ipNet.IP.To4() != nil {
			if ipv4 == nil {
				ipv4 = ipNet.IP
			}
		} else if ipv6 == nil {
			ipv6 = ipNet.IP
		}
	}
	if ipv4 == nil && ipv6 == nil {
		return nil, nil, fmt.Errorf("网卡 %s 没有可用的单播地址", ifaceName)
	}
	return ipv4, ipv6, nil
}

// familyDialer dials from the interface address whose IP family matches the
// destination. A socket bound to an IPv6 address cannot reach an IPv4-only host
// (and vice versa), so one bound dialer per family is kept and the destination
// is resolved first to pick between them.
type familyDialer struct {
	v4, v6   *net.Dialer // nil when the interface has no address of that family
	resolver *net.Resolver
}

func (d *familyDialer) dialContext(ctx context.Context, network, address string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(address)
	if err != nil {
		return nil, err
	}
	resolver := d.resolver
	if resolver == nil {
		resolver = net.DefaultResolver
	}

	// net.Dialer shares its Timeout between the name lookup and the addresses of
	// a host name. Dialing literal addresses one by one would give each the full
	// Timeout, so keep one overall deadline, started before the lookup, and split
	// what is left between the remaining addresses.
	var deadline time.Time
	for _, bound := range []*net.Dialer{d.v4, d.v6} {
		if bound != nil && bound.Timeout > 0 {
			deadline = time.Now().Add(bound.Timeout)
			break
		}
	}
	lookupCtx := ctx
	if !deadline.IsZero() {
		var cancelLookup context.CancelFunc
		lookupCtx, cancelLookup = context.WithDeadline(ctx, deadline)
		defer cancelLookup()
	}
	ips, err := resolver.LookupIPAddr(lookupCtx, host)
	if err != nil {
		return nil, err
	}

	type candidate struct {
		dialer  *net.Dialer
		network string
		address string
	}
	var candidates []candidate
	for _, ip := range ips {
		boundDialer, ipNetwork := d.v6, "tcp6"
		if ip.IP.To4() != nil {
			boundDialer, ipNetwork = d.v4, "tcp4"
		}
		if boundDialer == nil || ((network == "tcp4" || network == "tcp6") && network != ipNetwork) {
			continue
		}
		candidates = append(candidates, candidate{boundDialer, ipNetwork, net.JoinHostPort(ip.String(), port)})
	}
	if len(candidates) == 0 {
		return nil, fmt.Errorf("dial %s %s: 目标地址与绑定网卡的IP协议族不匹配", network, address)
	}

	var errs []error
	for i, c := range candidates {
		attemptCtx, cancel := ctx, context.CancelFunc(func() {})
		if !deadline.IsZero() {
			attemptCtx, cancel = context.WithTimeout(ctx, time.Until(deadline)/time.Duration(len(candidates)-i))
		}
		conn, err := c.dialer.DialContext(attemptCtx, c.network, c.address)
		cancel()
		if err == nil {
			return conn, nil
		}
		errs = append(errs, err)
		if ctx.Err() != nil {
			break
		}
	}
	return nil, errors.Join(errs...)
}

// CreateHTTPClientWithInterface 创建绑定指定网卡的HTTP客户端
func CreateHTTPClientWithInterface(ifaceName string) *http.Client {
	if ifaceName == "" {
		return CreateHTTPClient()
	}
	ipv4, ipv6, err := getLocalAddrsFromInterface(ifaceName)
	if err != nil {
		Log("绑定网卡失败, 将使用默认网卡. 网卡: %s, 错误: %v", ifaceName, err)
		return CreateHTTPClient()
	}
	fd := &familyDialer{resolver: dialer.Resolver}
	if ipv4 != nil {
		fd.v4 = newHTTPDialer(&net.TCPAddr{IP: ipv4})
		setLinuxBindToDevice(fd.v4, ifaceName)
	}
	if ipv6 != nil {
		fd.v6 = newHTTPDialer(&net.TCPAddr{IP: ipv6})
		setLinuxBindToDevice(fd.v6, ifaceName)
	}
	transport := &http.Transport{
		Proxy:                 http.ProxyFromEnvironment,
		DialContext:           fd.dialContext,
		ForceAttemptHTTP2:     true,
		MaxIdleConns:          100,
		IdleConnTimeout:       90 * time.Second,
		TLSHandshakeTimeout:   10 * time.Second,
		ExpectContinueTimeout: 1 * time.Second,
	}
	if insecureSkipVerify {
		transport.TLSClientConfig = &tls.Config{InsecureSkipVerify: true}
	}
	return &http.Client{
		Timeout:   30 * time.Second,
		Transport: transport,
	}
}

// CreateBoundNoProxyHTTPClient 创建无代理且绑定指定网卡的HTTP客户端
func CreateBoundNoProxyHTTPClient(network, ifaceName string) *http.Client {
	if ifaceName == "" {
		return CreateNoProxyHTTPClient(network)
	}
	localIP, err := getLocalAddrFromInterfaceByNetwork(ifaceName, network)
	if err != nil {
		Log("绑定网卡失败, 将使用默认网卡. 网卡: %s, 错误: %v", ifaceName, err)
		return CreateNoProxyHTTPClient(network)
	}
	localAddrIP := net.ParseIP(localIP)
	if localAddrIP == nil {
		Log("绑定网卡失败, 将使用默认网卡. 网卡: %s, 网络: %s, 错误: 本地IP无效: %s", ifaceName, network, localIP)
		return CreateNoProxyHTTPClient(network)
	}
	localAddr := localTCPAddr(localAddrIP, network, ifaceName)
	boundDialer := newHTTPDialer(localAddr)
	setLinuxBindToDevice(boundDialer, ifaceName)
	transport := &http.Transport{
		// no proxy
		DisableKeepAlives: true,
		DialContext: func(ctx context.Context, _, address string) (net.Conn, error) {
			return boundDialer.DialContext(ctx, network, address)
		},
		ForceAttemptHTTP2:     true,
		MaxIdleConns:          100,
		IdleConnTimeout:       90 * time.Second,
		TLSHandshakeTimeout:   10 * time.Second,
		ExpectContinueTimeout: 1 * time.Second,
	}
	if insecureSkipVerify {
		transport.TLSClientConfig = &tls.Config{InsecureSkipVerify: true}
	}
	return &http.Client{
		Timeout:   30 * time.Second,
		Transport: transport,
	}
}

var noProxyTcp4Transport = &http.Transport{
	// no proxy
	// DisableKeepAlives
	DisableKeepAlives: true,
	// tcp4
	DialContext: func(ctx context.Context, network, address string) (net.Conn, error) {
		return dialer.DialContext(ctx, "tcp4", address)
	},
	// from http.DefaultTransport
	ForceAttemptHTTP2:     true,
	MaxIdleConns:          100,
	IdleConnTimeout:       90 * time.Second,
	TLSHandshakeTimeout:   10 * time.Second,
	ExpectContinueTimeout: 1 * time.Second,
}

var noProxyTcp6Transport = &http.Transport{
	// no proxy
	// DisableKeepAlives
	DisableKeepAlives: true,
	// tcp6
	DialContext: func(ctx context.Context, network, address string) (net.Conn, error) {
		return dialer.DialContext(ctx, "tcp6", address)
	},
	// from http.DefaultTransport
	ForceAttemptHTTP2:     true,
	MaxIdleConns:          100,
	IdleConnTimeout:       90 * time.Second,
	TLSHandshakeTimeout:   10 * time.Second,
	ExpectContinueTimeout: 1 * time.Second,
}

// CreateNoProxyHTTPClient Create NoProxy HTTP Client
func CreateNoProxyHTTPClient(network string) *http.Client {
	if network == "tcp6" {
		return &http.Client{
			Timeout:   30 * time.Second,
			Transport: noProxyTcp6Transport,
		}
	}

	return &http.Client{
		Timeout:   30 * time.Second,
		Transport: noProxyTcp4Transport,
	}
}

// SetInsecureSkipVerify 将所有 http.Transport 的 InsecureSkipVerify 设置为 true
func SetInsecureSkipVerify() {
	insecureSkipVerify = true
	transports := []*http.Transport{defaultTransport, noProxyTcp4Transport, noProxyTcp6Transport}

	for _, transport := range transports {
		transport.TLSClientConfig = &tls.Config{InsecureSkipVerify: true}
	}
}
