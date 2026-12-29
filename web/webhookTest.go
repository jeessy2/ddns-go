package web

import (
	"encoding/json"
	"net/http"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/util"
)

func WebhookTest(writer http.ResponseWriter, request *http.Request) {
	writer.Header().Set("Content-Type", "application/json; charset=utf-8")

	var data struct {
		URL         string `json:"URL"`
		RequestBody string `json:"RequestBody"`
		Headers     string `json:"Headers"`
	}
	err := json.NewDecoder(request.Body).Decode(&data)
	if err != nil {
		msg := util.LogStr("数据解析失败, 请刷新页面重试")
		util.Log("数据解析失败, 请刷新页面重试")
		_ = json.NewEncoder(writer).Encode(map[string]string{"result": "error", "msg": msg})
		return
	}

	url := data.URL
	requestBody := data.RequestBody
	headers := data.Headers

	if url == "" {
		msg := util.LogStr("请输入Webhook的URL")
		util.Log("请输入Webhook的URL")
		_ = json.NewEncoder(writer).Encode(map[string]string{"result": "error", "msg": msg})
		return
	}

	var domains = make([]*config.Domain, 1)
	domains[0] = &config.Domain{}
	domains[0].DomainName = "example.com"
	domains[0].SubDomain = "test"
	domains[0].UpdateStatus = config.UpdatedSuccess

	fakeDomains := &config.Domains{
		Ipv4Addr:    "127.0.0.1",
		Ipv4Domains: domains,
		Ipv6Addr:    "::1",
		Ipv6Domains: domains,
	}

	fakeConfig := &config.Config{
		Webhook: config.Webhook{
			WebhookURL:         url,
			WebhookRequestBody: requestBody,
			WebhookHeaders:     headers,
		},
	}

	config.ExecWebhook(fakeDomains, fakeConfig)
	_ = json.NewEncoder(writer).Encode(map[string]string{"result": "ok"})
}
