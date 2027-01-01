package web

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/dns"
	"github.com/jeessy2/ddns-go/v7/util"
)

var runDNSOnce = func() {
	go dns.RunOnce()
}

// Save 保存
func Save(writer http.ResponseWriter, request *http.Request) {
	result := checkAndSave(request)
	dnsConfJsonStr := "[]"
	if result == "ok" {
		conf, _ := config.GetConfigCached()
		dnsConfJsonStr = getDnsConfStr(conf.DnsConf)
	}
	writer.Header().Set("Content-Type", "application/json; charset=utf-8")
	byt, _ := json.Marshal(map[string]string{"result": result, "dnsConf": dnsConfJsonStr})

	writer.Write(byt)
}

func isEmptyDnsConf4JS(v dnsConf4JS) bool {
	return v.Name == "" &&
		v.DnsName == "" &&
		v.DnsID == "" &&
		v.DnsSecret == "" &&
		v.DnsExtParam == "" &&
		v.TTL == "" &&
		!v.Ipv4Enable &&
		v.Ipv4GetType == "" &&
		v.Ipv4Url == "" &&
		v.Ipv4NetInterface == "" &&
		v.Ipv4Cmd == "" &&
		v.Ipv4Domains == "" &&
		!v.Ipv6Enable &&
		v.Ipv6GetType == "" &&
		v.Ipv6Url == "" &&
		v.Ipv6NetInterface == "" &&
		v.Ipv6Cmd == "" &&
		v.Ipv6Reg == "" &&
		v.Ipv6Domains == "" &&
		v.HttpInterface == ""
}

func checkAndSave(request *http.Request) string {
	conf, _ := config.GetConfigCached()

	// 从请求中读取 JSON 数据
	var data struct {
		Username           string       `json:"Username"`
		Password           string       `json:"Password"`
		Lang               string       `json:"Lang"`
		NotAllowWanAccess  bool         `json:"NotAllowWanAccess"`
		WebhookURL         string       `json:"WebhookURL"`
		WebhookRequestBody string       `json:"WebhookRequestBody"`
		WebhookHeaders     string       `json:"WebhookHeaders"`
		DnsConf            []dnsConf4JS `json:"DnsConf"`
	}

	// 解析请求中的 JSON 数据
	err := json.NewDecoder(request.Body).Decode(&data)
	if err != nil {
		return util.LogStr("数据解析失败, 请刷新页面重试")
	}
	usernameNew := strings.TrimSpace(data.Username)
	passwordNew := data.Password

	if strings.TrimSpace(data.Lang) != "" {
		conf.Lang = util.InitLogLang(data.Lang)
	} else {
		conf.Lang = util.InitLogLang(conf.Lang)
	}

	conf.NotAllowWanAccess = data.NotAllowWanAccess
	conf.WebhookURL = strings.TrimSpace(data.WebhookURL)
	conf.WebhookRequestBody = strings.TrimSpace(data.WebhookRequestBody)
	conf.WebhookHeaders = strings.TrimSpace(data.WebhookHeaders)

	// 如果新密码不为空则检查是否够强, 内/外网要求强度不同
	conf.Username = usernameNew
	if passwordNew != "" {
		hashedPwd, err := conf.CheckPassword(passwordNew)
		if err != nil {
			return err.Error()
		}
		conf.Password = hashedPwd
	}

	// 帐号密码不能为空
	if conf.Username == "" || conf.Password == "" {
		return util.LogStr("必须输入用户名/密码")
	}

	dnsConfFromJS := data.DnsConf
	var dnsConfArray []config.DnsConfig
	for k, v := range dnsConfFromJS {
		if isEmptyDnsConf4JS(v) {
			continue
		}
		dnsConf := config.DnsConfig{Name: v.Name, TTL: v.TTL}
		// 覆盖以前的配置
		dnsConf.DNS.Name = v.DnsName
		dnsConf.DNS.ID = strings.TrimSpace(v.DnsID)
		dnsConf.DNS.Secret = strings.TrimSpace(v.DnsSecret)
		dnsConf.DNS.ExtParam = strings.TrimSpace(v.DnsExtParam)

		if v.Ipv4Domains == "" && v.Ipv6Domains == "" {
			util.Log("第 %s 个配置未填写域名", util.Ordinal(len(dnsConfArray)+1, conf.Lang))
		}

		dnsConf.Ipv4.Enable = v.Ipv4Enable
		dnsConf.Ipv4.GetType = v.Ipv4GetType
		dnsConf.Ipv4.URL = strings.TrimSpace(v.Ipv4Url)
		dnsConf.Ipv4.NetInterface = v.Ipv4NetInterface
		dnsConf.Ipv4.Cmd = strings.TrimSpace(v.Ipv4Cmd)
		dnsConf.Ipv4.Domains = util.SplitLines(v.Ipv4Domains)

		dnsConf.Ipv6.Enable = v.Ipv6Enable
		dnsConf.Ipv6.GetType = v.Ipv6GetType
		dnsConf.Ipv6.URL = strings.TrimSpace(v.Ipv6Url)
		dnsConf.Ipv6.NetInterface = v.Ipv6NetInterface
		dnsConf.Ipv6.Cmd = strings.TrimSpace(v.Ipv6Cmd)
		dnsConf.Ipv6.Ipv6Reg = strings.TrimSpace(v.Ipv6Reg)
		dnsConf.Ipv6.Domains = util.SplitLines(v.Ipv6Domains)
		dnsConf.HttpInterface = strings.TrimSpace(v.HttpInterface)

		// 优先按 OrigIndex 还原未修改的脱敏 ID/Secret（OrigIndex < 0 表示新增配置；nil 表示兼容未携带 OrigIndex 的旧调用方按 k 回退）
		origIdx := k
		if v.OrigIndex != nil {
			origIdx = *v.OrigIndex
		}
		if origIdx >= 0 && origIdx < len(conf.DnsConf) {
			c := &conf.DnsConf[origIdx]
			idHide, secretHide := getHideIDSecret(c)
			if dnsConf.DNS.ID == idHide {
				dnsConf.DNS.ID = c.DNS.ID
			}
			if dnsConf.DNS.Secret == secretHide {
				dnsConf.DNS.Secret = c.DNS.Secret
			}
		}

		dnsConfArray = append(dnsConfArray, dnsConf)
	}
	conf.DnsConf = dnsConfArray

	// 保存到用户目录
	err = conf.SaveConfig()

	// 只运行一次
	util.ForceCompareGlobal = true
	runDNSOnce()

	// 回写错误信息
	if err != nil {
		return err.Error()
	}
	return "ok"
}
