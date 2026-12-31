package util

import (
	"encoding/hex"
	"net"
	"os"
	"strconv"
	"strings"
)

// procIfInet6 lists the IPv6 addresses of a Linux host with their flags. It does
// not exist on other systems.
const procIfInet6 = "/proc/net/if_inet6"

// Address flags from linux/if_addr.h.
const (
	ifaFlagDeprecated = 0x20 // the preferred lifetime is over
	ifaFlagPermanent  = 0x80 // the valid lifetime is unlimited
)

// InterfaceAddrs 获取网卡的地址, 已弃用(deprecated)的公网IPv6地址排在其他公网IPv6地址之后, 其余顺序不变.
// 仅Linux能识别已弃用的地址
func InterfaceAddrs(iface *net.Interface) ([]net.Addr, error) {
	addrs, err := iface.Addrs()
	if err != nil {
		return nil, err
	}
	// 读取失败时保持系统返回的顺序
	table, _ := os.ReadFile(procIfInet6)
	return deprecatedLast(addrs, iface.Name, string(table)), nil
}

// deprecatedLast moves the global IPv6 addresses of ifaceName that table (the
// content of /proc/net/if_inet6) marks as deprecated behind its other global IPv6
// addresses. IPv4 and private addresses keep their positions.
func deprecatedLast(addrs []net.Addr, ifaceName, table string) []net.Addr {
	deprecated := map[string]bool{}
	for line := range strings.Lines(table) {
		// address, interface index, prefix length, scope, flags, interface name
		fields := strings.Fields(line)
		if len(fields) != 6 || fields[5] != ifaceName {
			continue
		}
		flags, err := strconv.ParseUint(fields[4], 16, 32)
		// A permanent address is normally deprecated on purpose, to keep it from being
		// used as a source address. It still works.
		if err == nil && flags&(ifaFlagDeprecated|ifaFlagPermanent) == ifaFlagDeprecated {
			deprecated[fields[0]] = true
		}
	}

	var positions []int
	var current, old []net.Addr
	for i, addr := range addrs {
		ipNet, ok := addr.(*net.IPNet)
		if !ok || ipNet.IP.To4() != nil || !ipNet.IP.IsGlobalUnicast() || ipNet.IP.IsPrivate() {
			continue
		}
		positions = append(positions, i)
		if deprecated[hex.EncodeToString(ipNet.IP)] {
			old = append(old, addr)
		} else {
			current = append(current, addr)
		}
	}
	for i, addr := range append(current, old...) {
		addrs[positions[i]] = addr
	}
	return addrs
}
