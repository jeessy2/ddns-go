package dns

import (
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v6/config"
	"github.com/jeessy2/ddns-go/v6/util"
)

func TestVercelAddUpdateDomainRecords(t *testing.T) {
	const otherTypes = `{"id":"mx","name":"www","type":"MX","value":"mail.example.com"},{"id":"aaaa","name":"www","type":"AAAA","value":"2001:db8::1"}`

	tests := []struct {
		name        string
		listStatus  int
		records     string
		wantRequest string // request sent after the listing
		wantStatus  string
	}{
		{
			name:        "update the record of the same type",
			listStatus:  http.StatusOK,
			records:     otherTypes + `,{"id":"a","name":"www","type":"A","value":"192.0.2.1"}`,
			wantRequest: "PATCH /v1/domains/records/a",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "only other types exist, create it",
			listStatus:  http.StatusOK,
			records:     otherTypes,
			wantRequest: "POST /v2/domains/example.com/records",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:       "listing failed",
			listStatus: http.StatusForbidden,
			wantStatus: config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			sent := ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					status, reply := http.StatusOK, "{}"
					if request.Method == http.MethodGet {
						status, reply = tt.listStatus, `{"records":[`+tt.records+`]}`
					} else {
						sent = request.Method + " " + request.URL.Path
					}
					return &http.Response{
						StatusCode: status,
						Body:       io.NopCloser(strings.NewReader(reply)),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: "www"}
			v := Vercel{
				Domains: config.Domains{
					Ipv4Addr:    "192.0.2.2",
					Ipv4Cache:   &util.IpCache{},
					Ipv4Domains: []*config.Domain{domain},
				},
				httpClient: client,
			}
			v.addUpdateDomainRecords("A")

			if sent != tt.wantRequest {
				t.Errorf("request after the listing = %q, want %q", sent, tt.wantRequest)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
