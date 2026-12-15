package util

import (
	"context"
	"errors"
	"net"
	"strings"
	"testing"
	"time"
)

func TestNewHTTPDialerInheritsCustomDNSResolver(t *testing.T) {
	originalResolver := dialer.Resolver
	t.Cleanup(func() {
		dialer.Resolver = originalResolver
	})

	customResolver := &net.Resolver{PreferGo: true}
	dialer.Resolver = customResolver

	boundDialer := newHTTPDialer(&net.TCPAddr{IP: net.ParseIP("192.0.2.1")})
	if boundDialer.Resolver != customResolver {
		t.Fatal("bound HTTP dialer did not inherit the custom DNS resolver")
	}
}

func listenForTest(t *testing.T, network, addr string) net.Listener {
	t.Helper()
	l, err := net.Listen(network, addr)
	if err != nil {
		t.Skipf("cannot listen on %s: %v", addr, err)
	}
	t.Cleanup(func() { l.Close() })
	go func() {
		for {
			c, err := l.Accept()
			if err != nil {
				return
			}
			c.Close()
		}
	}()
	return l
}

func TestFamilyDialerPicksLocalAddressByDestinationFamily(t *testing.T) {
	v4Server := listenForTest(t, "tcp4", "127.0.0.1:0")
	v6Server := listenForTest(t, "tcp6", "[::1]:0")

	both := &familyDialer{
		v4: newHTTPDialer(&net.TCPAddr{IP: net.ParseIP("127.0.0.1")}),
		v6: newHTTPDialer(&net.TCPAddr{IP: net.ParseIP("::1")}),
	}

	tests := []struct {
		name    string
		dialer  *familyDialer
		network string
		address string
		wantErr bool
	}{
		{"IPv4-only host with IPv4 and IPv6 bound", both, "tcp", v4Server.Addr().String(), false},
		{"IPv6-only host with IPv4 and IPv6 bound", both, "tcp", v6Server.Addr().String(), false},
		{"explicit tcp4", both, "tcp4", v4Server.Addr().String(), false},
		{"explicit tcp6", both, "tcp6", v6Server.Addr().String(), false},
		{"tcp4 never falls back to an IPv6 destination", both, "tcp4", v6Server.Addr().String(), true},
		{"IPv4-only host with only IPv6 bound", &familyDialer{v6: both.v6}, "tcp", v4Server.Addr().String(), true},
		{"IPv6-only host with only IPv4 bound", &familyDialer{v4: both.v4}, "tcp", v6Server.Addr().String(), true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			defer cancel()
			conn, err := tt.dialer.dialContext(ctx, tt.network, tt.address)
			if conn != nil {
				conn.Close()
			}
			if (err != nil) != tt.wantErr {
				t.Fatalf("dialContext(%q, %q) error = %v, wantErr %v", tt.network, tt.address, err, tt.wantErr)
			}
		})
	}
}

func TestFamilyDialerTriesNextAddressWhenOneFails(t *testing.T) {
	server := listenForTest(t, "tcp4", "127.0.0.1:0")
	_, port, _ := net.SplitHostPort(server.Addr().String())

	// "localhost" can resolve to ::1 first; only 127.0.0.1 has a listener here.
	fd := &familyDialer{
		v4: newHTTPDialer(&net.TCPAddr{IP: net.ParseIP("127.0.0.1")}),
		v6: newHTTPDialer(&net.TCPAddr{IP: net.ParseIP("::1")}),
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	conn, err := fd.dialContext(ctx, "tcp", net.JoinHostPort("localhost", port))
	if err != nil {
		t.Fatalf("dialContext(localhost) error = %v", err)
	}
	conn.Close()
}

func TestFamilyDialerUsesCustomResolver(t *testing.T) {
	server := listenForTest(t, "tcp4", "127.0.0.1:0")
	_, port, _ := net.SplitHostPort(server.Addr().String())

	fd := &familyDialer{
		v4:       newHTTPDialer(&net.TCPAddr{IP: net.ParseIP("127.0.0.1")}),
		resolver: &net.Resolver{PreferGo: true, Dial: func(context.Context, string, string) (net.Conn, error) { return nil, errors.New("custom resolver used") }},
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_, err := fd.dialContext(ctx, "tcp", net.JoinHostPort("example.invalid", port))
	if err == nil || !strings.Contains(err.Error(), "custom resolver used") {
		t.Fatalf("dialContext() error = %v, want the custom resolver to be consulted", err)
	}
}
