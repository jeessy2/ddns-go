package config

import (
	"net"
	"net/http"
	"net/http/httptest"
	"testing"
)

const forbiddenPage = `<html>
<head><title>403 Forbidden</title></head>
<body>
<center><h1>403 Forbidden</h1></center>
<hr><center>nginx</center>
</body>
</html>`

func newTextServer(t *testing.T, network, addr string, status int, body string) *httptest.Server {
	t.Helper()
	l, err := net.Listen(network, addr)
	if err != nil {
		t.Skipf("cannot listen on %s %s: %v", network, addr, err)
	}
	srv := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	srv.Listener.Close()
	srv.Listener = l
	srv.Start()
	t.Cleanup(srv.Close)
	return srv
}

// TestGetIpv4AddrFromUrlFallback checks that the next URL is tried when a URL
// answers without an IPv4 address in its body (for example a 403 error page).
func TestGetIpv4AddrFromUrlFallback(t *testing.T) {
	bad := newTextServer(t, "tcp4", "127.0.0.1:0", http.StatusForbidden, forbiddenPage)
	good := newTextServer(t, "tcp4", "127.0.0.1:0", http.StatusOK, "203.0.113.7\n")

	var conf DnsConfig
	conf.Ipv4.URL = bad.URL + ", " + good.URL
	if got := conf.getIpv4AddrFromUrl(); got != "203.0.113.7" {
		t.Errorf("getIpv4AddrFromUrl() = %q, want %q", got, "203.0.113.7")
	}
}

// TestGetIpv6AddrFromUrlFallback is the IPv6 variant of TestGetIpv4AddrFromUrlFallback.
func TestGetIpv6AddrFromUrlFallback(t *testing.T) {
	bad := newTextServer(t, "tcp6", "[::1]:0", http.StatusOK, "no address here")
	good := newTextServer(t, "tcp6", "[::1]:0", http.StatusOK, "2001:db8::7\n")

	var conf DnsConfig
	conf.Ipv6.URL = bad.URL + "," + good.URL
	if got := conf.getIpv6AddrFromUrl(); got != "2001:db8::7" {
		t.Errorf("getIpv6AddrFromUrl() = %q, want %q", got, "2001:db8::7")
	}
}
