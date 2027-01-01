package dns

import (
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
)

func TestHuaweicloudCreateMatchesExactZone(t *testing.T) {
	tests := []struct {
		name           string
		zonesReply     string
		wantPostPath   string
		wantUpdateStat string
	}{
		{
			name:           "selects exact zone when fuzzy match appears first",
			zonesReply:     `{"zones":[{"id":"zone-other","name":"my-example.com."},{"id":"zone-exact","name":"example.com."}]}`,
			wantPostPath:   "/v2.1/zones/zone-exact/recordsets",
			wantUpdateStat: config.UpdatedSuccess,
		},
		{
			name:           "fails without creating when only fuzzy match is returned",
			zonesReply:     `{"zones":[{"id":"zone-other","name":"my-example.com."}]}`,
			wantPostPath:   "",
			wantUpdateStat: config.UpdatedFailed,
		},
		{
			name:           "fails when zones list is empty",
			zonesReply:     `{"zones":[]}`,
			wantPostPath:   "",
			wantUpdateStat: config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			postPath := ""
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					var reply string
					switch {
					case request.Method == http.MethodGet && request.URL.Path == "/v2.1/recordsets":
						reply = `{"recordsets":[]}`
					case request.Method == http.MethodGet && request.URL.Path == "/v2/zones":
						reply = tt.zonesReply
					case request.Method == http.MethodPost:
						postPath = request.URL.Path
						reply = `{"id":"rs-1","name":"www.example.com.","type":"A","records":["192.0.2.2"]}`
					default:
						t.Fatalf("unexpected request: %s %s", request.Method, request.URL.Path)
					}
					return &http.Response{
						StatusCode: http.StatusOK,
						Body:       io.NopCloser(strings.NewReader(reply)),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: "www"}
			hw := Huaweicloud{
				Domains:    newTestDomains(domain),
				TTL:        300,
				httpClient: client,
			}
			hw.AddUpdateDomainRecords()

			if postPath != tt.wantPostPath {
				t.Errorf("POST path = %q, want %q", postPath, tt.wantPostPath)
			}
			if string(domain.UpdateStatus) != tt.wantUpdateStat {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantUpdateStat)
			}
		})
	}
}
