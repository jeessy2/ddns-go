package dns

import (
	"crypto/hmac"
	"crypto/sha1"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"time"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/util"
)

// Tnethk DNS实现
type Tnethk struct {
	DNS        config.DNS
	Domains    config.Domains
	TTL        string
	httpClient *http.Client
	// 最近一次请求的完整URL,用于异常诊断
	lastURL string
}

type TnethkRecord struct {
	ID     nowcnID `json:"id"`
	Domain string
	Host   string
	Type   string
	Value  string
	State  int
	// Name    string
	// Enabled string
}

type TnethkRecordListResp struct {
	TnethkBaseResult
	Data []TnethkRecord
}

type TnethkBaseResult struct {
	RequestId string `json:"RequestId"`
	// 注意:新增/修改接口返回的 Id 是字符串,不能用 int 接收
	Id    string `json:"Id"`
	Error string `json:"error"`
}

// Init 初始化
func (tnethk *Tnethk) Init(dnsConf *config.DnsConfig, ipv4cache *util.IpCache, ipv6cache *util.IpCache) {
	tnethk.Domains.Ipv4Cache = ipv4cache
	tnethk.Domains.Ipv6Cache = ipv6cache
	tnethk.DNS = dnsConf.DNS
	tnethk.Domains.GetNewIp(dnsConf)
	if dnsConf.TTL == "" {
		// 默认600s
		tnethk.TTL = "600"
	} else {
		tnethk.TTL = dnsConf.TTL
	}
	tnethk.httpClient = dnsConf.GetHTTPClient()
}

// AddUpdateDomainRecords 添加或更新IPv4/IPv6记录
func (tnethk *Tnethk) AddUpdateDomainRecords() config.Domains {
	tnethk.addUpdateDomainRecords("A")
	tnethk.addUpdateDomainRecords("AAAA")
	return tnethk.Domains
}

func (tnethk *Tnethk) addUpdateDomainRecords(recordType string) {
	ipAddr, domains := tnethk.Domains.GetNewIpResult(recordType)

	if ipAddr == "" {
		return
	}

	for _, domain := range domains {
		result, err := tnethk.getRecordList(domain, recordType)
		if err != nil {
			util.Log("查询域名信息发生异常! %s", err)
			domain.UpdateStatus = config.UpdatedFailed
			continue
		}

		if len(result.Data) > 0 {
			// 默认第一个
			recordSelected := result.Data[0]
			params := domain.GetCustomParams()
			if params.Has("Id") {
				for i := 0; i < len(result.Data); i++ {
					if result.Data[i].ID.String() == params.Get("Id") {
						recordSelected = result.Data[i]
					}
				}
			}
			// 更新
			tnethk.modify(recordSelected, domain, recordType, ipAddr)
		} else {
			// 新增
			tnethk.create(domain, recordType, ipAddr)
		}
	}
}

// create 创建DNS记录
func (tnethk *Tnethk) create(domain *config.Domain, recordType string, ipAddr string) {
	param := map[string]string{
		"Domain": domain.DomainName,
		"Host":   domain.GetSubDomain(),
		"Type":   recordType,
		"Value":  ipAddr,
		"Ttl":    tnethk.TTL,
	}
	res, err := tnethk.request("/api/Dns/AddDomainRecord", param, "GET")
	if err != nil {
		util.Log("新增域名解析 %s 失败! 异常信息: %s", domain, err.Error())
		domain.UpdateStatus = config.UpdatedFailed
		return
	}
	var result NowcnBaseResult
	err = json.Unmarshal(res, &result)
	if err != nil {
		util.Log("新增域名解析 %s 失败! 异常信息: %s, 请求URL: %s, 响应内容: %s", domain, err.Error(), tnethk.lastURL, string(res))
		domain.UpdateStatus = config.UpdatedFailed
		return
	}
	if result.Error != "" {
		util.Log("新增域名解析 %s 失败! 异常信息: %s", domain, result.Error)
		domain.UpdateStatus = config.UpdatedFailed
	} else {
		domain.UpdateStatus = config.UpdatedSuccess
	}
}

// modify 修改DNS记录
func (tnethk *Tnethk) modify(record TnethkRecord, domain *config.Domain, recordType string, ipAddr string) {
	// 相同不修改
	if record.Value == ipAddr {
		util.Log("你的IP %s 没有变化, 域名 %s", ipAddr, domain)
		return
	}
	param := map[string]string{
		"Id":     record.ID.String(),
		"Domain": domain.DomainName,
		"Host":   domain.GetSubDomain(),
		"Type":   recordType,
		"Value":  ipAddr,
		"Ttl":    tnethk.TTL,
	}
	res, err := tnethk.request("/api/Dns/UpdateDomainRecord", param, "GET")
	if err != nil {
		util.Log("更新域名解析 %s 失败! 异常信息: %s", domain, err.Error())
		domain.UpdateStatus = config.UpdatedFailed
		return
	}
	var result NowcnBaseResult
	err = json.Unmarshal(res, &result)
	if err != nil {
		util.Log("更新域名解析 %s 失败! 异常信息: %s, 请求URL: %s, 响应内容: %s", domain, err.Error(), tnethk.lastURL, string(res))
		domain.UpdateStatus = config.UpdatedFailed
		return
	}
	if result.Error != "" {
		util.Log("更新域名解析 %s 失败! 异常信息: %s", domain, result.Error)
		domain.UpdateStatus = config.UpdatedFailed
	} else {
		util.Log("更新域名解析 %s 成功! IP: %s", domain, ipAddr)
		domain.UpdateStatus = config.UpdatedSuccess
	}
}

// getRecordList 获取域名记录列表
func (tnethk *Tnethk) getRecordList(domain *config.Domain, typ string) (result TnethkRecordListResp, err error) {
	param := map[string]string{
		"Domain": domain.DomainName,
		"Type":   typ,
		"Host":   domain.GetSubDomain(),
	}
	res, err := tnethk.request("/api/Dns/DescribeRecordIndex", param, "GET")
	if err != nil {
		return result, err
	}
	err = json.Unmarshal(res, &result)
	if err != nil {
		// 注意:此处能走到,说明HTTP返回了200但body为空或非JSON(鉴权失败常表现为200+空body)
		return result, fmt.Errorf("解析响应失败: %s, 请求URL: %s, 响应内容: %s", err.Error(), tnethk.lastURL, string(res))
	}
	if result.Error != "" {
		return result, fmt.Errorf("%s", result.Error)
	}
	return
}

func (tnethk *Tnethk) queryParams(param map[string]any) string {
	var queryParams []string
	for key, value := range param {
		// 只对键进行URL编码，值保持原样（特别是@符号）
		encodedKey := url.QueryEscape(key)
		valueStr := fmt.Sprintf("%v", value)
		// 对值进行选择性编码，保留@符号
		encodedValue := strings.ReplaceAll(url.QueryEscape(valueStr), "%40", "@")
		encodedValue = strings.ReplaceAll(encodedValue, "%3A", ":")
		queryParams = append(queryParams, encodedKey+"="+encodedValue)
	}
	return strings.Join(queryParams, "&")
}

func (t *Tnethk) sign(params map[string]string, method string) (string, error) {
	// 添加公共参数
	// 注意:该系列 API 的实例参数名是 AccessInstanceID,
	// 写成 AccessKeyID 会返回 401 IllegalVCP
	params["AccessInstanceID"] = t.DNS.ID
	params["SignatureMethod"] = "HMAC-SHA1"
	params["SignatureNonce"] = fmt.Sprintf("%d", time.Now().UnixNano())
	params["Timestamp"] = time.Now().UTC().Format("2006-01-02T15:04:05Z")

	// 1. 排序参数(按首字母顺序)
	var keys []string
	for k := range params {
		if k != "Signature" { // 排除Signature参数
			keys = append(keys, k)
		}
	}
	sort.Strings(keys)

	// 2. 构造规范化请求字符串
	var canonicalizedQuery []string
	for _, k := range keys {
		// URL编码参数名和参数值
		encodedKey := util.PercentEncode(k)
		encodedValue := util.PercentEncode(params[k])
		canonicalizedQuery = append(canonicalizedQuery, encodedKey+"="+encodedValue)
	}
	canonicalizedQueryString := strings.Join(canonicalizedQuery, "&")

	// 3. 构造待签名字符串
	stringToSign := method + "&" + util.PercentEncode("/") + "&" + util.PercentEncode(canonicalizedQueryString)

	// 4. 计算HMAC-SHA1签名
	key := t.DNS.Secret + "&"
	h := hmac.New(sha1.New, []byte(key))
	h.Write([]byte(stringToSign))
	signature := base64.StdEncoding.EncodeToString(h.Sum(nil))

	// 5. 添加签名到参数中
	params["Signature"] = signature

	// 6. 重新构造最终的查询字符串(包含签名)
	keys = append(keys, "Signature")
	sort.Strings(keys)
	var finalQuery []string
	for _, k := range keys {
		encodedKey := util.PercentEncode(k)
		encodedValue := util.PercentEncode(params[k])
		finalQuery = append(finalQuery, encodedKey+"="+encodedValue)
	}

	return strings.Join(finalQuery, "&"), nil
}

func (t *Tnethk) request(apiPath string, params map[string]string, method string) ([]byte, error) {
	// 生成签名
	queryString, err := t.sign(params, method)
	if err != nil {
		return nil, fmt.Errorf("生成签名失败: %v", err)
	}

	// 构造完整URL
	baseURL := "https://www.tnet.hk"
	fullURL := baseURL + apiPath + "?" + queryString
	// 记录最近请求URL,用于异常诊断
	t.lastURL = fullURL

	// 创建HTTP请求
	req, err := http.NewRequest(method, fullURL, nil)
	if err != nil {
		return nil, fmt.Errorf("创建请求失败: %v", err)
	}

	// 设置请求头
	req.Header.Set("Accept", "application/json")

	// 发送请求
	client := t.httpClient
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("请求失败: %v", err)
	}
	defer resp.Body.Close()

	// 读取响应
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("读取响应失败: %v", err)
	}

	// 检查HTTP状态码
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("API请求失败，请求URL: %s, 状态码: %d, 响应: %s", fullURL, resp.StatusCode, string(body))
	}

	return body, nil
}
