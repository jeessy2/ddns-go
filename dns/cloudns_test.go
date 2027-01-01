package dns

import (
	"io"
	"net/http"
	"path"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
)

func TestClouDNSAddUpdateDomainRecords(t *testing.T) {
	tests := []struct {
		name       string
		subDomain  string
		listReply  string
		wantAction string // 查询之后的请求
		wantStatus string
	}{
		{
			name:       "record exists, update it",
			subDomain:  "www",
			listReply:  `{"1":{"id":"1","type":"A","host":"www","record":"192.0.2.1"}}`,
			wantAction: "mod-record.json",
			wantStatus: config.UpdatedSuccess,
		},
		{
			name:       "root record exists, update it",
			listReply:  `{"1":{"id":"1","type":"A","host":"","record":"192.0.2.1"}}`,
			wantAction: "mod-record.json",
			wantStatus: config.UpdatedSuccess,
		},
		{
			name:       "no records, create it",
			subDomain:  "www",
			listReply:  `[]`,
			wantAction: "add-record.json",
			wantStatus: config.UpdatedSuccess,
		},
		{
			name:       "no root record, create it",
			listReply:  `[]`,
			wantAction: "add-record.json",
			wantStatus: config.UpdatedSuccess,
		},
		{
			name:       "listing failed",
			subDomain:  "www",
			listReply:  `{"status":"Failed","statusDescription":"Missing domain-name"}`,
			wantStatus: config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			action := ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					reply := tt.listReply
					name := path.Base(request.URL.Path)
					if err := request.ParseForm(); err != nil {
						t.Fatal(err)
					}
					form := request.PostForm
					if !form.Has("host") || form.Get("host") != tt.subDomain {
						t.Errorf("%s: host = %q, want %q", name, form["host"], tt.subDomain)
					}
					switch name {
					case "records.json":
						if form.Get("type") != "A" {
							t.Errorf("listing type = %q, want A", form.Get("type"))
						}
					case "add-record.json":
						if form.Get("record-type") != "A" || form.Has("type") {
							t.Errorf("creation requires record-type=A instead of type")
						}
					case "mod-record.json":
						if form.Get("record-id") != "1" {
							t.Errorf("record-id = %q, want 1", form.Get("record-id"))
						}
					}
					if name != "records.json" {
						action = name
						reply = `{"status":"Success","statusDescription":"OK"}`
					}
					return &http.Response{
						StatusCode: http.StatusOK,
						Body:       io.NopCloser(strings.NewReader(reply)),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: tt.subDomain}
			cl := ClouDNS{Domains: newTestDomains(domain), httpClient: client}
			cl.addUpdateDomainRecords("A")

			if action != tt.wantAction {
				t.Errorf("request after the listing = %q, want %q", action, tt.wantAction)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
