package dns

import (
	"errors"
	"net/http"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/util"
)

func TestDynadotRequestErrorMarksAllDomainsFailed(t *testing.T) {
	first := &config.Domain{DomainName: "example.com", SubDomain: "a"}
	second := &config.Domain{DomainName: "example.com", SubDomain: "b"}

	d := Dynadot{
		Domains: config.Domains{
			Ipv4Addr:    "192.0.2.2",
			Ipv4Cache:   &util.IpCache{},
			Ipv4Domains: []*config.Domain{first, second},
		},
		httpClient: &http.Client{
			Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
				return nil, errors.New("network error")
			}),
		},
	}
	d.addOrUpdateDomainRecords("A")

	for _, domain := range []*config.Domain{first, second} {
		if string(domain.UpdateStatus) != config.UpdatedFailed {
			t.Errorf("%s update status = %q, want %q", domain, domain.UpdateStatus, config.UpdatedFailed)
		}
	}
}
