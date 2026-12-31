package dns

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/url"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/util"
)

const (
	// CloudnsEndpoint ClouDNS Endpoint
	CloudnsEndpoint string = "https://api.cloudns.net/dns/"
)

// ClouDNS ClouDNS
type ClouDNS struct {
	DNS        config.DNS
	Domains    config.Domains
	TTL        string
	httpClient *http.Client
}

// ClouDNSRecord record
type ClouDNSRecord struct {
	ID    string `json:"id"`
	Type  string `json:"type"`
	Host  string `json:"host"`
	Value string `json:"record"`
}

// ClouDNSResp generic response
type ClouDNSResp struct {
	Status            string `json:"status"`
	StatusDescription string `json:"statusDescription"`
}

// Init 初始化
func (cl *ClouDNS) Init(dnsConf *config.DnsConfig, ipv4cache *util.IpCache, ipv6cache *util.IpCache) {
	cl.Domains.Ipv4Cache = ipv4cache
	cl.Domains.Ipv6Cache = ipv6cache
	cl.DNS = dnsConf.DNS
	cl.Domains.GetNewIp(dnsConf)
	if dnsConf.TTL == "" {
		// Default 3600 (ClouDNS minimum for some plans)
		cl.TTL = "3600"
	} else {
		cl.TTL = dnsConf.TTL
	}
	cl.httpClient = dnsConf.GetHTTPClient()
}

// AddUpdateDomainRecords 添加或更新IPv4/IPv6记录
func (cl *ClouDNS) AddUpdateDomainRecords() config.Domains {
	cl.addUpdateDomainRecords("A")
	cl.addUpdateDomainRecords("AAAA")
	return cl.Domains
}

func (cl *ClouDNS) addUpdateDomainRecords(recordType string) {
	ipAddr, domains := cl.Domains.GetNewIpResult(recordType)

	if ipAddr == "" {
		return
	}

	for _, domain := range domains {
		// Get current record information
		records, err := cl.getRecords(domain, recordType)

		if err != nil {
			util.Log("查询域名 %s 信息发生异常! %v", domain, err)
			domain.UpdateStatus = config.UpdatedFailed
			continue
		}

		var recordSelected *ClouDNSRecord
		if len(records) > 0 {
			// Find the first record of the matching type and host
			for _, r := range records {
				// The host of a root domain record is empty
				if r.Host == "" {
					r.Host = "@"
				}
				if r.Type == recordType && r.Host == domain.GetSubDomain() {
					temp := r
					recordSelected = &temp
					break
				}
			}
		}

		if recordSelected != nil {
			// Exist, modify
			cl.modify(recordSelected, domain, recordType, ipAddr)
		} else {
			// Not exist, create
			cl.create(domain, recordType, ipAddr)
		}
	}
}

// getRecords gets the records of the type for the domain, keyed by record ID
func (cl *ClouDNS) getRecords(domain *config.Domain, recordType string) (records map[string]ClouDNSRecord, err error) {
	params := url.Values{}
	params.Set("auth-id", cl.DNS.ID)
	params.Set("auth-password", cl.DNS.Secret)
	params.Set("domain-name", domain.DomainName)
	params.Set("host", domain.GetSubDomain())
	params.Set("type", recordType)

	var body json.RawMessage
	err = cl.request("records.json", params, &body)
	// ClouDNS returns [] instead of an object when there are no records
	if err != nil || string(body) == "[]" {
		return
	}

	var result ClouDNSResp
	if json.Unmarshal(body, &result) == nil && result.Status != "" {
		return nil, errors.New(result.StatusDescription)
	}

	err = json.Unmarshal(body, &records)
	return
}

// create
func (cl *ClouDNS) create(domain *config.Domain, recordType string, ipAddr string) {
	params := url.Values{}
	params.Set("auth-id", cl.DNS.ID)
	params.Set("auth-password", cl.DNS.Secret)
	params.Set("domain-name", domain.DomainName)
	params.Set("host", domain.GetSubDomain())
	params.Set("type", recordType)
	params.Set("record", ipAddr)
	params.Set("ttl", cl.TTL)

	var result ClouDNSResp
	err := cl.request("add-record.json", params, &result)

	if err != nil {
		util.Log("新增域名解析 %s 失败! 异常信息: %v", domain, err)
		domain.UpdateStatus = config.UpdatedFailed
		return
	}

	if result.Status == "Success" {
		util.Log("新增域名解析 %s 成功! IP: %s", domain, ipAddr)
		domain.UpdateStatus = config.UpdatedSuccess
	} else {
		util.Log("新增域名解析 %s 失败! 异常信息: %s", domain, result.StatusDescription)
		domain.UpdateStatus = config.UpdatedFailed
	}
}

// modify
func (cl *ClouDNS) modify(recordSelected *ClouDNSRecord, domain *config.Domain, recordType string, ipAddr string) {
	// Same, no change
	if recordSelected.Value == ipAddr {
		util.Log("你的IP %s 没有变化, 域名 %s", ipAddr, domain)
		return
	}

	params := url.Values{}
	params.Set("auth-id", cl.DNS.ID)
	params.Set("auth-password", cl.DNS.Secret)
	params.Set("domain-name", domain.DomainName)
	params.Set("record-id", recordSelected.ID)
	params.Set("host", domain.GetSubDomain())
	params.Set("record", ipAddr)
	params.Set("ttl", cl.TTL)

	var result ClouDNSResp
	err := cl.request("modify-record.json", params, &result)

	if err != nil {
		util.Log("更新域名解析 %s 失败! 异常信息: %v", domain, err)
		domain.UpdateStatus = config.UpdatedFailed
		return
	}

	if result.Status == "Success" {
		util.Log("更新域名解析 %s 成功! IP: %s", domain, ipAddr)
		domain.UpdateStatus = config.UpdatedSuccess
	} else {
		util.Log("更新域名解析 %s 失败! 异常信息: %s", domain, result.StatusDescription)
		domain.UpdateStatus = config.UpdatedFailed
	}
}

// request
func (cl *ClouDNS) request(action string, params url.Values, result interface{}) (err error) {
	resp, err := cl.httpClient.PostForm(CloudnsEndpoint+action, params)
	return util.GetHTTPResponse(resp, err, result)
}
