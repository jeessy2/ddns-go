package dns

import (
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v6/config"
	"github.com/jeessy2/ddns-go/v6/util"
)

// newTestDomains returns the IPv4 domains for a test, in the order in which they are updated.
func newTestDomains(domains ...*config.Domain) config.Domains {
	return config.Domains{
		Ipv4Addr:    "192.0.2.2",
		Ipv4Cache:   &util.IpCache{},
		Ipv4Domains: domains,
		Ipv6Cache:   &util.IpCache{},
	}
}

func TestQueryContinuesAfterFailedDomain(t *testing.T) {
	providers := map[string]func(config.Domains, *http.Client) DNS{
		"alidns": func(d config.Domains, c *http.Client) DNS { return &Alidns{Domains: d, httpClient: c} },
		"aliesa": func(d config.Domains, c *http.Client) DNS { return &Aliesa{Domains: d, httpClient: c} },
		"baidu":  func(d config.Domains, c *http.Client) DNS { return &BaiduCloud{Domains: d, httpClient: c} },
		"callback": func(d config.Domains, c *http.Client) DNS {
			return &Callback{Domains: d, httpClient: c, ipv4Enable: true, DNS: config.DNS{ID: "http://#{host}/"}}
		},
		"cloudflare":   func(d config.Domains, c *http.Client) DNS { return &Cloudflare{Domains: d, httpClient: c} },
		"cloudns":      func(d config.Domains, c *http.Client) DNS { return &ClouDNS{Domains: d, httpClient: c} },
		"dnsla":        func(d config.Domains, c *http.Client) DNS { return &Dnsla{Domains: d, httpClient: c} },
		"dnspod":       func(d config.Domains, c *http.Client) DNS { return &Dnspod{Domains: d, httpClient: c} },
		"dynv6":        func(d config.Domains, c *http.Client) DNS { return &Dynv6{Domains: d, httpClient: c} },
		"edgeone":      func(d config.Domains, c *http.Client) DNS { return &EdgeOne{Domains: d, httpClient: c} },
		"eranet":       func(d config.Domains, c *http.Client) DNS { return &Eranet{Domains: d, httpClient: c} },
		"huaweicloud":  func(d config.Domains, c *http.Client) DNS { return &Huaweicloud{Domains: d, httpClient: c} },
		"name_com":     func(d config.Domains, c *http.Client) DNS { return &NameCom{Domains: d, httpClient: c} },
		"namesilo":     func(d config.Domains, c *http.Client) DNS { return &NameSilo{Domains: d, httpClient: c} },
		"nowcn":        func(d config.Domains, c *http.Client) DNS { return &Nowcn{Domains: d, httpClient: c} },
		"porkbun":      func(d config.Domains, c *http.Client) DNS { return &Porkbun{Domains: d, httpClient: c} },
		"tencentcloud": func(d config.Domains, c *http.Client) DNS { return &TencentCloud{Domains: d, httpClient: c} },
		"tnethk":       func(d config.Domains, c *http.Client) DNS { return &Tnethk{Domains: d, httpClient: c} },
	}

	for name, newProvider := range providers {
		t.Run(name, func(t *testing.T) {
			client := &http.Client{
				Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
					return nil, errors.New("query failed")
				}),
			}
			// The space makes the callback URL of the first domain invalid.
			first := &config.Domain{DomainName: "example.com", SubDomain: "www", CustomParams: "host=a%20b"}
			second := &config.Domain{DomainName: "example.org", SubDomain: "www", CustomParams: "host=example.org"}
			newProvider(newTestDomains(first, second), client).AddUpdateDomainRecords()

			if second.UpdateStatus != config.UpdatedFailed {
				t.Errorf("the second domain was not queried, its update status is %q", second.UpdateStatus)
			}
		})
	}
}

func TestCloudflareContinuesAfterMissingZone(t *testing.T) {
	client := &http.Client{
		Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
			reply := `{"success":true,"result":[]}`
			if request.URL.Query().Get("name") == "example.org" {
				reply = `{"success":true,"result":[{"id":"zone"}]}`
			}
			return &http.Response{
				StatusCode: http.StatusOK,
				Body:       io.NopCloser(strings.NewReader(reply)),
				Header:     make(http.Header),
			}, nil
		}),
	}
	missing := &config.Domain{DomainName: "example.com", SubDomain: "www"}
	present := &config.Domain{DomainName: "example.org", SubDomain: "www"}
	cf := Cloudflare{Domains: newTestDomains(missing, present), httpClient: client}
	cf.AddUpdateDomainRecords()

	if missing.UpdateStatus != config.UpdatedFailed {
		t.Errorf("update status of the missing zone = %q, want %q", missing.UpdateStatus, config.UpdatedFailed)
	}
	if present.UpdateStatus != config.UpdatedSuccess {
		t.Errorf("update status of the next domain = %q, want %q", present.UpdateStatus, config.UpdatedSuccess)
	}
}

func TestAliesaUpdatesEveryOriginPool(t *testing.T) {
	client := &http.Client{
		Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
			reply := `{"Id":1}`
			switch request.URL.Query().Get("Action") {
			case "ListSites":
				reply = `{"TotalCount":1,"Sites":[{"SiteId":1}]}`
			case "ListOriginPools":
				reply = `{"TotalCount":1,"OriginPools":[{"Id":1,"Origins":[{"Name":"home","Address":"192.0.2.1"}]}]}`
			}
			return &http.Response{
				StatusCode: http.StatusOK,
				Body:       io.NopCloser(strings.NewReader(reply)),
				Header:     make(http.Header),
			}, nil
		}),
	}
	first := &config.Domain{DomainName: "example.com", SubDomain: "a.origin-pool", CustomParams: "Name=home"}
	second := &config.Domain{DomainName: "example.com", SubDomain: "b.origin-pool", CustomParams: "Name=home"}
	ali := Aliesa{Domains: newTestDomains(first, second), httpClient: client}
	ali.AddUpdateDomainRecords()

	for _, domain := range []*config.Domain{first, second} {
		if domain.UpdateStatus != config.UpdatedSuccess {
			t.Errorf("update status of %s = %q, want %q", domain, domain.UpdateStatus, config.UpdatedSuccess)
		}
	}
}
