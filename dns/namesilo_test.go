package dns

import (
	"io"
	"net/http"
	"path"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v6/config"
	"github.com/jeessy2/ddns-go/v6/util"
)

func TestNameSiloAddUpdateDomainRecords(t *testing.T) {
	tests := []struct {
		name       string
		listReply  string
		wantAction string // 查询之后的请求
		wantStatus string
	}{
		{
			name:       "record exists, update it",
			listReply:  `<code>300</code><detail>success</detail><resource_record><record_id>1</record_id><type>A</type><host>www</host><value>192.0.2.1</value></resource_record>`,
			wantAction: "dnsUpdateRecord",
			wantStatus: config.UpdatedSuccess,
		},
		{
			name:       "record not found, create it",
			listReply:  `<code>300</code><detail>success</detail>`,
			wantAction: "dnsAddRecord",
			wantStatus: config.UpdatedSuccess,
		},
		{
			name:       "listing failed, do not create a duplicate",
			listReply:  `<code>201</code><detail>Internal system error</detail>`,
			wantStatus: config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			action := ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					reply := tt.listReply
					if name := path.Base(request.URL.Path); name != "dnsListRecords" {
						action = name
						reply = `<code>300</code><detail>success</detail>`
					}
					return &http.Response{
						StatusCode: http.StatusOK,
						Body:       io.NopCloser(strings.NewReader("<namesilo><reply>" + reply + "</reply></namesilo>")),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: "www"}
			ns := NameSilo{
				Domains: config.Domains{
					Ipv4Addr:    "192.0.2.2",
					Ipv4Cache:   &util.IpCache{},
					Ipv4Domains: []*config.Domain{domain},
				},
				httpClient: client,
			}
			ns.addUpdateDomainRecords("A")

			if action != tt.wantAction {
				t.Errorf("request after the listing = %q, want %q", action, tt.wantAction)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
