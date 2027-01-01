package dns

import (
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
)

func TestGcoreGetZoneMatchesExactName(t *testing.T) {
	tests := []struct {
		name           string
		zonesReply     string
		wantActions    []string
		wantUpdateStat string
	}{
		{
			name:       "selects exact zone when another zone appears first",
			zonesReply: `{"zones":[{"id":1,"name":"my-example.com"},{"id":2,"name":"example.com"}],"total_amount":2}`,
			wantActions: []string{
				"GET /dns/v2/zones",
				"GET /dns/v2/zones/example.com/rrsets",
				"POST /dns/v2/zones/example.com/www.example.com/A",
			},
			wantUpdateStat: config.UpdatedSuccess,
		},
		{
			name:       "fails without querying or creating records when only unrelated zone is returned",
			zonesReply: `{"zones":[{"id":1,"name":"my-example.com"}],"total_amount":1}`,
			wantActions: []string{
				"GET /dns/v2/zones",
			},
			wantUpdateStat: config.UpdatedFailed,
		},
		{
			name:       "fails when zones list is empty",
			zonesReply: `{"zones":[],"total_amount":0}`,
			wantActions: []string{
				"GET /dns/v2/zones",
			},
			wantUpdateStat: config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var actions []string
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					actions = append(actions, request.Method+" "+request.URL.Path)
					var reply string
					switch {
					case request.Method == http.MethodGet && request.URL.Path == "/dns/v2/zones":
						reply = tt.zonesReply
					case request.Method == http.MethodGet && strings.HasSuffix(request.URL.Path, "/rrsets"):
						reply = `{"rrsets":[],"total_amount":0}`
					case request.Method == http.MethodPost:
						reply = `{}`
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
			gc := Gcore{
				Domains:    newTestDomains(domain),
				TTL:        120,
				httpClient: client,
			}
			gc.AddUpdateDomainRecords()

			if got, want := strings.Join(actions, ","), strings.Join(tt.wantActions, ","); got != want {
				t.Errorf("requests = %q, want %q", got, want)
			}
			if string(domain.UpdateStatus) != tt.wantUpdateStat {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantUpdateStat)
			}
		})
	}
}
