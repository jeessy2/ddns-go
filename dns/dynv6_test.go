package dns

import (
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/util"
)

func TestDynv6AddUpdateDomainRecords(t *testing.T) {
	const zones = `[{"id":1,"name":"home.dynv6.net"},{"id":2,"name":"myhome.dynv6.net"},{"id":3,"name":"lab.home.dynv6.net"}]`

	tests := []struct {
		name        string
		domain      config.Domain
		wantRequest string // request sent after the listings
		wantBody    string
		wantStatus  string
	}{
		{
			name:        "zone name that ends with another zone name",
			domain:      config.Domain{DomainName: "myhome.dynv6.net"},
			wantRequest: "PATCH /api/v2/zones/2",
			wantBody:    `"ipv4address":"192.0.2.2"`,
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "subdomain of a zone that ends with another zone name",
			domain:      config.Domain{DomainName: "myhome.dynv6.net", SubDomain: "www"},
			wantRequest: "POST /api/v2/zones/2/records",
			wantBody:    `"name":"www"`,
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "zone below another zone",
			domain:      config.Domain{DomainName: "home.dynv6.net", SubDomain: "www.lab"},
			wantRequest: "POST /api/v2/zones/3/records",
			wantBody:    `"name":"www"`,
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "subdomain of the first zone",
			domain:      config.Domain{DomainName: "home.dynv6.net", SubDomain: "www"},
			wantRequest: "POST /api/v2/zones/1/records",
			wantBody:    `"name":"www"`,
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:       "no zone for this domain",
			domain:     config.Domain{DomainName: "otherhome.dynv6.net"},
			wantStatus: config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			sent, body := "", ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					reply := "{}"
					switch {
					case request.URL.Path == "/api/v2/zones":
						reply = zones
					case request.Method == http.MethodGet:
						reply = "[]"
					default:
						sent = request.Method + " " + request.URL.Path
						content, _ := io.ReadAll(request.Body)
						body = string(content)
					}
					return &http.Response{
						StatusCode: http.StatusOK,
						Body:       io.NopCloser(strings.NewReader(reply)),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := tt.domain
			d := Dynv6{
				Domains: config.Domains{
					Ipv4Addr:    "192.0.2.2",
					Ipv4Cache:   &util.IpCache{},
					Ipv4Domains: []*config.Domain{&domain},
				},
				httpClient: client,
			}
			d.addUpdateDomainRecords("A")

			if sent != tt.wantRequest {
				t.Errorf("request after the listings = %q, want %q", sent, tt.wantRequest)
			}
			if !strings.Contains(body, tt.wantBody) {
				t.Errorf("request body = %s, want it to contain %s", body, tt.wantBody)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
