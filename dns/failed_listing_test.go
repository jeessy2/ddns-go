package dns

import (
	"errors"
	"io"
	"net/http"
	"path"
	"strings"
	"testing"

	"github.com/jeessy2/ddns-go/v7/config"
)

// A failed listing must not be read as "the record does not exist", or a second record is created.
func TestListingRecords(t *testing.T) {
	tencentAction := func(r *http.Request) string { return r.Header.Get("X-TC-Action") }
	dnspodAction := func(r *http.Request) string { return path.Base(r.URL.Path) }
	trafficRouteAction := func(r *http.Request) string { return r.URL.Query().Get("Action") }

	newTencentCloud := func(d config.Domains, c *http.Client) DNS { return &TencentCloud{Domains: d, httpClient: c} }
	newDnspod := func(d config.Domains, c *http.Client) DNS { return &Dnspod{Domains: d, httpClient: c} }
	newTrafficRoute := func(d config.Domains, c *http.Client) DNS { return &TrafficRoute{Domains: d, httpClient: c} }

	const trafficRouteZones = `{"Result":{"Zones":[{"ZID":1,"ZoneName":"example.com"}]}}`

	tests := []struct {
		name        string
		newProvider func(config.Domains, *http.Client) DNS
		action      func(*http.Request) string
		replies     map[string]string // 没有回复的请求视为网络错误
		wantActions string
		wantStatus  string
	}{
		{
			name:        "tencentcloud, record exists",
			newProvider: newTencentCloud,
			action:      tencentAction,
			replies: map[string]string{
				"DescribeRecordList": `{"Response":{"RecordCountInfo":{"TotalCount":1},"RecordList":[{"RecordId":1,"Value":"192.0.2.1"}]}}`,
				"ModifyRecord":       `{"Response":{"RecordId":1}}`,
			},
			wantActions: "DescribeRecordList,ModifyRecord",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "tencentcloud, no record",
			newProvider: newTencentCloud,
			action:      tencentAction,
			replies: map[string]string{
				"DescribeRecordList": `{"Response":{"Error":{"Code":"ResourceNotFound.NoDataOfRecord","Message":"记录列表为空。"}}}`,
				"CreateRecord":       `{"Response":{"RecordId":1}}`,
			},
			wantActions: "DescribeRecordList,CreateRecord",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "tencentcloud, listing failed",
			newProvider: newTencentCloud,
			action:      tencentAction,
			replies: map[string]string{
				"DescribeRecordList": `{"Response":{"Error":{"Code":"InternalError","Message":"内部错误"}}}`,
				"CreateRecord":       `{"Response":{"RecordId":1}}`,
			},
			wantActions: "DescribeRecordList",
			wantStatus:  config.UpdatedFailed,
		},
		{
			name:        "dnspod, record exists",
			newProvider: newDnspod,
			action:      dnspodAction,
			replies: map[string]string{
				"Record.List":   `{"status":{"code":"1"},"records":[{"id":"1","value":"192.0.2.1"}]}`,
				"Record.Modify": `{"status":{"code":"1"}}`,
			},
			wantActions: "Record.List,Record.Modify",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "dnspod, no record",
			newProvider: newDnspod,
			action:      dnspodAction,
			replies: map[string]string{
				"Record.List":   `{"status":{"code":"10","message":"No records"}}`,
				"Record.Create": `{"status":{"code":"1"}}`,
			},
			wantActions: "Record.List,Record.Create",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "dnspod, listing failed",
			newProvider: newDnspod,
			action:      dnspodAction,
			replies: map[string]string{
				"Record.List":   `{"status":{"code":"-2","message":"API usage is limited"}}`,
				"Record.Create": `{"status":{"code":"1"}}`,
			},
			wantActions: "Record.List",
			wantStatus:  config.UpdatedFailed,
		},
		{
			name:        "trafficroute, record exists",
			newProvider: newTrafficRoute,
			action:      trafficRouteAction,
			replies: map[string]string{
				"ListZones":    trafficRouteZones,
				"ListRecords":  `{"Result":{"Records":[{"RecordID":"1","Host":"www","Type":"A","Value":"192.0.2.1"}]}}`,
				"UpdateRecord": `{"Result":{"RecordID":"1"}}`,
			},
			wantActions: "ListZones,ListRecords,UpdateRecord",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "trafficroute, no record",
			newProvider: newTrafficRoute,
			action:      trafficRouteAction,
			replies: map[string]string{
				"ListZones":    trafficRouteZones,
				"ListRecords":  `{"Result":{"TotalCount":0}}`,
				"CreateRecord": `{"Result":{"RecordID":"1"}}`,
			},
			wantActions: "ListZones,ListRecords,CreateRecord",
			wantStatus:  config.UpdatedSuccess,
		},
		{
			name:        "trafficroute, listing failed",
			newProvider: newTrafficRoute,
			action:      trafficRouteAction,
			replies: map[string]string{
				"ListZones":    trafficRouteZones,
				"CreateRecord": `{"Result":{"RecordID":"1"}}`,
			},
			wantActions: "ListZones,ListRecords",
			wantStatus:  config.UpdatedFailed,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var actions []string
			client := &http.Client{
				Transport: roundTripFunc(func(request *http.Request) (*http.Response, error) {
					action := tt.action(request)
					actions = append(actions, action)
					reply, ok := tt.replies[action]
					if !ok {
						return nil, errors.New("query failed")
					}
					return &http.Response{
						StatusCode: http.StatusOK,
						Body:       io.NopCloser(strings.NewReader(reply)),
						Header:     make(http.Header),
					}, nil
				}),
			}

			domain := &config.Domain{DomainName: "example.com", SubDomain: "www"}
			tt.newProvider(newTestDomains(domain), client).AddUpdateDomainRecords()

			if got := strings.Join(actions, ","); got != tt.wantActions {
				t.Errorf("requests = %q, want %q", got, tt.wantActions)
			}
			if string(domain.UpdateStatus) != tt.wantStatus {
				t.Errorf("update status = %q, want %q", domain.UpdateStatus, tt.wantStatus)
			}
		})
	}
}
