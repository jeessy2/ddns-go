package dns

import (
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
)

func TestNameComUpdateStatus(t *testing.T) {
	const record = `{"id":1,"host":"www","type":"A","answer":"192.0.2.1"}`

	tests := []struct {
		name        string
		records     string
		replyStatus int    // status of the reply to a create or update request
		wantRequest string // request sent after the listing
		wantStatus  string
	}{
		{
			name:        "create",
			replyStatus: http.StatusOK,
			wantRequest: "POST /core/v1/domains/example.com/records",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "update",
			records:     record,
			replyStatus: http.StatusOK,
			wantRequest: "PUT /core/v1/domains/example.com/records/1",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:    "same IP",
			records: strings.Replace(record, "192.0.2.1", "192.0.2.2", 1),
		},
		{
			name:        "create refused",
			replyStatus: http.StatusForbidden,
			wantRequest: "POST /core/v1/domains/example.com/records",
			wantStatus:  config.UpdatedFailed,
		},
		{
			name:        "update refused",
			records:     record,
			replyStatus: http.StatusForbidden,
			wantRequest: "PUT /core/v1/domains/example.com/records/1",
			wantStatus:  config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			sent := ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					status, reply := tt.replyStatus, record
					if request.Method == http.MethodGet {
						status, reply = http.StatusOK, `{"totalCount":0}`
						if tt.records != "" {
							reply = `{"totalCount":1,"records":[` + tt.records + `]}`
						}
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
			n := NameCom{Domains: newTestDomains(domain), TTL: "300", httpClient: client}
			n.AddUpdateDomainRecords()

			if sent != tt.wantRequest {
				t.Errorf("request after the listing = %q, want %q", sent, tt.wantRequest)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
