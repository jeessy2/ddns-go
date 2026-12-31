package util

import (
	"net"
	"reflect"
	"testing"
)

func TestDeprecatedLast(t *testing.T) {
	const (
		oldAddr = "2001:db8:a::1/64"
		newAddr = "2001:db8:b::1/64"
		tmpAddr = "2001:db8:b::2/64"
		ulaAddr = "fd00::1/64"
		v4Addr  = "192.0.2.1/24"

		oldPreferred  = "20010db8000a00000000000000000001 02 40 00 00     eth0\n"
		oldDeprecated = "20010db8000a00000000000000000001 02 40 00 20     eth0\n"
		newPreferred  = "20010db8000b00000000000000000001 02 40 00 00     eth0\n"
		newDeprecated = "20010db8000b00000000000000000001 02 40 00 21     eth0\n"
		oldPermanent  = "20010db8000a00000000000000000001 02 40 00 a0     eth0\n"
		tmpTemporary  = "20010db8000b00000000000000000002 02 40 00 01     eth0\n"
		otherIface    = "20010db8000a00000000000000000001 03 40 00 20    eth01\n"
	)

	tests := []struct {
		name  string
		addrs []string
		table string
		want  []string
	}{
		{"deprecated address goes last", []string{oldAddr, newAddr}, oldDeprecated + newPreferred, []string{newAddr, oldAddr}},
		{"other addresses keep their order", []string{v4Addr, oldAddr, tmpAddr, newAddr}, oldDeprecated + tmpTemporary + newPreferred, []string{v4Addr, tmpAddr, newAddr, oldAddr}},
		{"private address keeps its position", []string{oldAddr, ulaAddr, newAddr}, oldDeprecated + newPreferred, []string{newAddr, ulaAddr, oldAddr}},
		{"private address does not replace a deprecated one", []string{oldAddr, ulaAddr}, oldDeprecated, []string{oldAddr, ulaAddr}},
		{"permanent address deprecated on purpose", []string{oldAddr, newAddr}, oldPermanent + newPreferred, []string{oldAddr, newAddr}},
		{"nothing deprecated", []string{oldAddr, tmpAddr, newAddr}, oldPreferred + tmpTemporary + newPreferred, []string{oldAddr, tmpAddr, newAddr}},
		{"deprecated together with another flag", []string{newAddr, oldAddr}, newDeprecated + oldPreferred, []string{oldAddr, newAddr}},
		{"only deprecated addresses", []string{oldAddr, newAddr}, oldDeprecated + newDeprecated, []string{oldAddr, newAddr}},
		{"deprecated on another interface", []string{oldAddr, newAddr}, otherIface + oldPreferred + newPreferred, []string{oldAddr, newAddr}},
		{"no table", []string{oldAddr, newAddr}, "", []string{oldAddr, newAddr}},
		{"unreadable lines", []string{oldAddr, newAddr}, "20010db8000a00000000000000000001 02 40\n20010db8000a00000000000000000001 02 40 00 zz eth0\n", []string{oldAddr, newAddr}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var addrs []net.Addr
			for _, s := range tt.addrs {
				ip, ipNet, err := net.ParseCIDR(s)
				if err != nil {
					t.Fatal(err)
				}
				addrs = append(addrs, &net.IPNet{IP: ip, Mask: ipNet.Mask})
			}

			var got []string
			for _, addr := range deprecatedLast(addrs, "eth0", tt.table) {
				got = append(got, addr.String())
			}
			if !reflect.DeepEqual(got, tt.want) {
				t.Errorf("got %v, want %v", got, tt.want)
			}
		})
	}
}
