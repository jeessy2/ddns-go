package dns

import (
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v6/config"
	"github.com/jeessy2/ddns-go/v6/util"
)

func TestBaiduAddUpdateDomainRecords(t *testing.T) {
	const otherTypes = `{"recordId":1,"domain":"www","rdtype":"MX","rdata":"mail.example.com"},{"recordId":2,"domain":"www","rdtype":"AAAA","rdata":"2001:db8::1"}`

	tests := []struct {
		name        string
		records     string
		wantRequest string // path and record ID of the request sent after the listing
	}{
		{
			name:        "update the record of the same type",
			records:     otherTypes + `,{"recordId":3,"domain":"www","rdtype":"A","rdata":"192.0.2.1"}`,
			wantRequest: "/v1/domain/resolve/edit 3",
		},
		{
			name:        "only other types exist, create it",
			records:     otherTypes,
			wantRequest: "/v1/domain/resolve/add 0",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			sent := ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					reply := "{}"
					if request.URL.Path == "/v1/domain/resolve/list" {
						reply = `{"result":[` + tt.records + `]}`
					} else {
						var body BaiduModifyRequest
						if err := json.NewDecoder(request.Body).Decode(&body); err != nil {
							t.Fatal(err)
						}
						sent = request.URL.Path + " " + strconv.FormatUint(uint64(body.RecordId), 10)
					}
					return &http.Response{
						StatusCode: http.StatusOK,
						Body:       io.NopCloser(strings.NewReader(reply)),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: "www"}
			baidu := BaiduCloud{
				Domains: config.Domains{
					Ipv4Addr:    "192.0.2.2",
					Ipv4Cache:   &util.IpCache{},
					Ipv4Domains: []*config.Domain{domain},
				},
				httpClient: client,
			}
			baidu.addUpdateDomainRecords("A")

			if sent != tt.wantRequest {
				t.Errorf("request after the listing = %q, want %q", sent, tt.wantRequest)
			}
			if string(domain.UpdateStatus) != config.UpdatedSuccess {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, config.UpdatedSuccess)
			}
		})
	}
}
