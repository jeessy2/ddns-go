package web

import (
	"embed"
	"encoding/json"
	"fmt"
	"html/template"
	"net/http"
	"os"
	"sort"
	"strings"

	"github.com/jeessy2/ddns-go/v7/config"
)

//go:embed writing.html
var writingEmbedFile embed.FS

const VersionEnv = "DDNS_GO_VERSION"

// js中的dns配置（仅用于Web前后端JSON传输，不写入YAML配置文件）
type dnsConf4JS struct {
	OrigIndex        *int   `json:"OrigIndex,omitempty"`
	Name             string `json:"Name"`
	DnsName          string `json:"DnsName"`
	DnsID            string `json:"DnsID"`
	DnsSecret        string `json:"DnsSecret"`
	DnsExtParam      string `json:"DnsExtParam"`
	TTL              string `json:"TTL"`
	Ipv4Enable       bool   `json:"Ipv4Enable"`
	Ipv4GetType      string `json:"Ipv4GetType"`
	Ipv4Url          string `json:"Ipv4Url"`
	Ipv4NetInterface string `json:"Ipv4NetInterface"`
	Ipv4Cmd          string `json:"Ipv4Cmd"`
	Ipv4Domains      string `json:"Ipv4Domains"`
	Ipv6Enable       bool   `json:"Ipv6Enable"`
	Ipv6GetType      string `json:"Ipv6GetType"`
	Ipv6Url          string `json:"Ipv6Url"`
	Ipv6NetInterface string `json:"Ipv6NetInterface"`
	Ipv6Cmd          string `json:"Ipv6Cmd"`
	Ipv6Reg          string `json:"Ipv6Reg"`
	Ipv6Domains      string `json:"Ipv6Domains"`
	HttpInterface    string `json:"HttpInterface"`
}

// Writing 填写信息
func Writing(writer http.ResponseWriter, request *http.Request) {
	tmpl, err := template.ParseFS(writingEmbedFile, "writing.html")
	if err != nil {
		fmt.Println("Error happened..")
		fmt.Println(err)
		return
	}

	conf, err := config.GetConfigCached()
	// 默认禁止公网访问
	if err != nil {
		conf.NotAllowWanAccess = true
	}

	ipv4, ipv6, _ := config.GetNetInterface()
	if ipv4 == nil {
		ipv4 = []config.NetInterface{}
	}
	if ipv6 == nil {
		ipv6 = []config.NetInterface{}
	}

	// 获取所有网卡（去重合并IPv4和IPv6网卡名称并排序）
	allIfaceNames := map[string]bool{}
	for _, iface := range ipv4 {
		allIfaceNames[iface.Name] = true
	}
	for _, iface := range ipv6 {
		allIfaceNames[iface.Name] = true
	}
	allInterfaces := make([]config.NetInterface, 0, len(allIfaceNames))
	for name := range allIfaceNames {
		allInterfaces = append(allInterfaces, config.NetInterface{Name: name})
	}
	sort.Slice(allInterfaces, func(i, j int) bool {
		return allInterfaces[i].Name < allInterfaces[j].Name
	})

	version := os.Getenv(VersionEnv)
	bootData := struct {
		Page               string                `json:"page"`
		Version            string                `json:"version"`
		Lang               string                `json:"lang"`
		NotAllowWanAccess  bool                  `json:"notAllowWanAccess"`
		Username           string                `json:"username"`
		WebhookURL         string                `json:"webhookURL"`
		WebhookRequestBody string                `json:"webhookRequestBody"`
		WebhookHeaders     string                `json:"webhookHeaders"`
		DnsConf            []dnsConf4JS          `json:"dnsConf"`
		Ipv4               []config.NetInterface `json:"ipv4"`
		Ipv6               []config.NetInterface `json:"ipv6"`
		AllInterfaces      []config.NetInterface `json:"allInterfaces"`
	}{
		Page:               "writing",
		Version:            version,
		Lang:               conf.Lang,
		NotAllowWanAccess:  conf.NotAllowWanAccess,
		Username:           conf.User.Username,
		WebhookURL:         conf.WebhookURL,
		WebhookRequestBody: conf.WebhookRequestBody,
		WebhookHeaders:     conf.WebhookHeaders,
		DnsConf:            getDnsConfList(conf.DnsConf),
		Ipv4:               ipv4,
		Ipv6:               ipv6,
		AllInterfaces:      allInterfaces,
	}
	bootBytes, _ := json.Marshal(bootData)

	writer.Header().Set("Content-Type", "text/html; charset=utf-8")
	err = tmpl.Execute(writer, struct {
		BootJSON template.JS
		Version  string
	}{
		BootJSON: template.JS(bootBytes),
		Version:  version,
	})
	if err != nil {
		fmt.Println("Error happened..")
		fmt.Println(err)
	}
}

func getDnsConfList(dnsConf []config.DnsConfig) []dnsConf4JS {
	dnsConfArray := make([]dnsConf4JS, 0, len(dnsConf))
	for i, conf := range dnsConf {
		idx := i
		// 已存在配置文件，隐藏真实的ID、Secret
		idHide, secretHide := getHideIDSecret(&conf)
		dnsConfArray = append(dnsConfArray, dnsConf4JS{
			OrigIndex:        &idx,
			Name:             conf.Name,
			DnsName:          conf.DNS.Name,
			DnsID:            idHide,
			DnsSecret:        secretHide,
			DnsExtParam:      conf.DNS.ExtParam,
			TTL:              conf.TTL,
			Ipv4Enable:       conf.Ipv4.Enable,
			Ipv4GetType:      conf.Ipv4.GetType,
			Ipv4Url:          conf.Ipv4.URL,
			Ipv4NetInterface: conf.Ipv4.NetInterface,
			Ipv4Cmd:          conf.Ipv4.Cmd,
			Ipv4Domains:      strings.Join(conf.Ipv4.Domains, "\r\n"),
			Ipv6Enable:       conf.Ipv6.Enable,
			Ipv6GetType:      conf.Ipv6.GetType,
			Ipv6Url:          conf.Ipv6.URL,
			Ipv6NetInterface: conf.Ipv6.NetInterface,
			Ipv6Cmd:          conf.Ipv6.Cmd,
			Ipv6Reg:          conf.Ipv6.Ipv6Reg,
			Ipv6Domains:      strings.Join(conf.Ipv6.Domains, "\r\n"),
			HttpInterface:    conf.HttpInterface,
		})
	}
	return dnsConfArray
}

func getDnsConfStr(dnsConf []config.DnsConfig) string {
	byt, _ := json.Marshal(getDnsConfList(dnsConf))
	return string(byt)
}

// 显示的数量
const displayCount int = 3

// hideIDSecret 隐藏真实的ID、Secret
func getHideIDSecret(conf *config.DnsConfig) (idHide string, secretHide string) {
	if len(conf.DNS.ID) > displayCount && conf.DNS.Name != "callback" {
		idHide = conf.DNS.ID[:displayCount] + strings.Repeat("*", len(conf.DNS.ID)-displayCount)
	} else {
		idHide = conf.DNS.ID
	}
	if len(conf.DNS.Secret) > displayCount && conf.DNS.Name != "callback" {
		secretHide = conf.DNS.Secret[:displayCount] + strings.Repeat("*", len(conf.DNS.Secret)-displayCount)
	} else {
		secretHide = conf.DNS.Secret
	}
	return
}
