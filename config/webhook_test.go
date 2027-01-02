package config

import (
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"
)

// TestExtractHeaders 测试 parseHeaderArr
func TestExtractHeaders(t *testing.T) {
	input := `
a: foo
b: bar
c: foo:bar`
	expected := map[string]string{
		"a": "foo",
		"b": "bar",
		"c": "foo:bar",
	}

	parsedHeaders := extractHeaders(input)
	if !reflect.DeepEqual(parsedHeaders, expected) {
		t.Errorf("Expected %v, got %v", expected, parsedHeaders)
	}
}

// TestExecWebhookContentType 测试 Content-Type 只发送一次, 且优先使用 Headers 中填写的
func TestExecWebhookContentType(t *testing.T) {
	tests := []struct {
		name    string
		headers string
		body    string
		want    []string
	}{
		{"json", "", `{"ip":"#{ipv4Addr}"}`, []string{"application/json"}},
		{"form", "", "ip=#{ipv4Addr}", []string{"application/x-www-form-urlencoded"}},
		{"json from headers", "Content-Type: application/json", `{"ip":"#{ipv4Addr}"}`, []string{"application/json"}},
		{"other from headers", "content-type: text/markdown", "IP: #{ipv4Addr}", []string{"text/markdown"}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var got []string
			server := httptest.NewServer(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) {
				got = r.Header.Values("Content-Type")
			}))
			defer server.Close()

			domains := &Domains{
				Ipv4Addr:    "192.0.2.1",
				Ipv4Domains: []*Domain{{DomainName: "example.com", UpdateStatus: UpdatedSuccess}},
			}
			conf := &Config{Webhook: Webhook{
				WebhookURL:         server.URL,
				WebhookRequestBody: tt.body,
				WebhookHeaders:     tt.headers,
			}}
			ExecWebhook(domains, conf)

			if !reflect.DeepEqual(got, tt.want) {
				t.Errorf("Expected %v, got %v", tt.want, got)
			}
		})
	}
}
