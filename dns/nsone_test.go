package dns

import (
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
)

func TestNSOneGetRecordErrors(t *testing.T) {
	tests := []struct {
		name        string
		recordCode  int
		recordBody  string
		recordErr   error
		wantMethods string
		wantStatus  string
	}{
		{
			name:        "record query returns 500",
			recordCode:  http.StatusInternalServerError,
			recordBody:  `{"message":"server error"}`,
			wantMethods: "GET zone,GET record",
			wantStatus:  config.UpdatedFailed,
		},
		{
			name:        "record query returns network error",
			recordErr:   errors.New("network error"),
			wantMethods: "GET zone,GET record",
			wantStatus:  config.UpdatedFailed,
		},
		{
			name:        "record query returns 404",
			recordCode:  http.StatusNotFound,
			recordBody:  `{"message":"record not found"}`,
			wantMethods: "GET zone,GET record,PUT",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "record query returns empty answers",
			recordCode:  http.StatusOK,
			recordBody:  `{"answers":[]}`,
			wantMethods: "GET zone,GET record,PUT",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "record exists",
			recordCode:  http.StatusOK,
			recordBody:  `{"answers":[{"answer":["192.0.2.1"]}]}`,
			wantMethods: "GET zone,GET record,POST",
			wantStatus:  config.UpdatedSuccess,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var actions []string
			client := &http.Client{
				Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
					switch req.Method {
					case http.MethodGet:
						if strings.Contains(req.URL.Path, "/www.example.com/") {
							actions = append(actions, "GET record")
							if tt.recordErr != nil {
								return nil, tt.recordErr
							}
							return &http.Response{
								StatusCode: tt.recordCode,
								Body:       io.NopCloser(strings.NewReader(tt.recordBody)),
								Header:     make(http.Header),
							}, nil
						}
						actions = append(actions, "GET zone")
						return &http.Response{
							StatusCode: http.StatusOK,
							Body:       io.NopCloser(strings.NewReader(`{"zone":"example.com"}`)),
							Header:     make(http.Header),
						}, nil
					default:
						actions = append(actions, req.Method)
						return &http.Response{
							StatusCode: http.StatusOK,
							Body:       io.NopCloser(strings.NewReader(`{}`)),
							Header:     make(http.Header),
						}, nil
					}
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: "www"}
			nsone := &NSOne{Domains: newTestDomains(domain), httpClient: client}
			nsone.AddUpdateDomainRecords()

			if got := strings.Join(actions, ","); got != tt.wantMethods {
				t.Errorf("actions = %q, want %q", got, tt.wantMethods)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
