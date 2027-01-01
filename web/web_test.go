package web

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"testing"
	"time"

	"github.com/jeessy2/ddns-go/v7/config"
	"github.com/jeessy2/ddns-go/v7/util"
)

var bootJSONRe = regexp.MustCompile(`window\.__DDNS_GO_BOOT__\s*=\s*(\{.*\});`)

func extractBootJSON(t *testing.T, html string) []byte {
	t.Helper()
	m := bootJSONRe.FindStringSubmatch(html)
	if len(m) < 2 {
		t.Fatalf("failed to find __DDNS_GO_BOOT__ in rendered html:\n%s", html)
	}
	return []byte(m[1])
}

// resetConfigCache 触发重读临时配置文件
func resetConfigCache(t *testing.T, cfgPath string, rawYAML string) {
	t.Helper()
	t.Setenv(util.ConfigFilePathENV, cfgPath)
	if rawYAML != "" {
		if err := os.WriteFile(cfgPath, []byte(rawYAML), 0600); err != nil {
			t.Fatalf("write temp config failed: %v", err)
		}
		// 通过加载并 SaveConfig 或直接刷新缓存：如果之前缓存已存在，先用 SaveConfig 清空缓存后再覆盖测试文件
	}
	c, _ := config.GetConfigCached()
	_ = c.SaveConfig()
	if rawYAML != "" {
		if err := os.WriteFile(cfgPath, []byte(rawYAML), 0600); err != nil {
			t.Fatalf("overwrite temp config failed: %v", err)
		}
	} else {
		_ = os.Remove(cfgPath)
	}
}

func TestLoginEmptyUserAndInit(t *testing.T) {
	tmpFile := filepath.Join(t.TempDir(), ".ddns_go_config.yaml")
	resetConfigCache(t, tmpFile, "")

	req := httptest.NewRequest(http.MethodGet, "/login", nil)
	rec := httptest.NewRecorder()
	Login(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var boot struct {
		Page      string `json:"page"`
		EmptyUser bool   `json:"emptyUser"`
	}
	if err := json.Unmarshal(extractBootJSON(t, rec.Body.String()), &boot); err != nil {
		t.Fatalf("unmarshal login boot json failed: %v", err)
	}
	if boot.Page != "login" || !boot.EmptyUser {
		t.Fatalf("unexpected boot payload: %+v", boot)
	}
}

func TestLegacyYAMLCompatibilityAndOrigIndexSecretPreservation(t *testing.T) {
	tmpFile := filepath.Join(t.TempDir(), ".ddns_go_config.yaml")
	hashedPwd, err := util.HashPassword("StrongPass#2026")
	if err != nil {
		t.Fatalf("hash password failed: %v", err)
	}

	// 模拟老版本已存在的标准 .ddns_go_config.yaml 配置文件
	existingYAML := `dnsconf:
    - name: 家庭主宽带
      ipv4:
        enable: true
        gettype: url
        url: https://4.ipw.cn
        netinterface: ""
        cmd: ""
        domains:
            - home.example.com
      ipv6:
        enable: false
        gettype: netInterface
        url: ""
        netinterface: en0
        cmd: ""
        ipv6reg: '@1'
        domains: []
      dns:
        name: alidns
        id: LTAI5tRealAliyunID123
        secret: RealAliyunSecret987654321
        extparam: ""
      ttl: "600"
      httpinterface: ""
    - name: Vercel海外站点
      ipv4:
        enable: true
        gettype: url
        url: https://api.ipify.org
        netinterface: ""
        cmd: ""
        domains:
            - app.example.org
      ipv6:
        enable: true
        gettype: netInterface
        url: ""
        netinterface: en0
        cmd: ""
        ipv6reg: '@2'
        domains:
            - ipv6.example.org
      dns:
        name: vercel
        id: ""
        secret: VercelSuperSecretTokenXYZ
        extparam: team_abc123
      ttl: ""
      httpinterface: en0
user:
    username: admin
    password: ` + hashedPwd + `
webhook:
    webhookurl: https://hooks.example.com/notify
    webhookrequestbody: '{"ip":"#{ipv4Addr}"}'
    webhookheaders: 'Authorization: Bearer TEST'
notallowwanaccess: true
lang: zh
`
	resetConfigCache(t, tmpFile, existingYAML)

	// 1. 访问 Writing 页面，验证旧配置文件无损读取且密钥正确脱敏
	wReq := httptest.NewRequest(http.MethodGet, "/", nil)
	wRec := httptest.NewRecorder()
	Writing(wRec, wReq)

	var boot struct {
		Page              string       `json:"page"`
		Lang              string       `json:"lang"`
		NotAllowWanAccess bool         `json:"notAllowWanAccess"`
		Username          string       `json:"username"`
		WebhookURL        string       `json:"webhookURL"`
		DnsConf           []dnsConf4JS `json:"dnsConf"`
	}
	if err := json.Unmarshal(extractBootJSON(t, wRec.Body.String()), &boot); err != nil {
		t.Fatalf("unmarshal writing boot json failed: %v", err)
	}

	if len(boot.DnsConf) != 2 {
		t.Fatalf("expected 2 dns configs from legacy yaml, got %d", len(boot.DnsConf))
	}
	if !strings.HasPrefix(boot.DnsConf[0].DnsID, "LTA") || !strings.Contains(boot.DnsConf[0].DnsID, "*") {
		t.Fatalf("expected masked alidns ID, got %q", boot.DnsConf[0].DnsID)
	}
	if !strings.HasPrefix(boot.DnsConf[1].DnsSecret, "Ver") || !strings.Contains(boot.DnsConf[1].DnsSecret, "*") {
		t.Fatalf("expected masked vercel secret, got %q", boot.DnsConf[1].DnsSecret)
	}
	if boot.DnsConf[1].OrigIndex == nil || *boot.DnsConf[1].OrigIndex != 1 {
		t.Fatalf("expected OrigIndex=1 for second item, got %v", boot.DnsConf[1].OrigIndex)
	}

	// 2. 删除第 0 个配置（家庭主宽带），保留第 1 个配置（Vercel，仍处于脱敏状态）并新增第 2 个配置（Cloudflare）
	newIdx := -1
	vercelItem := boot.DnsConf[1]
	vercelItem.TTL = "120"
	newCloudflare := dnsConf4JS{
		OrigIndex:   &newIdx,
		Name:        "新增CF",
		DnsName:     "cloudflare",
		DnsSecret:   "CF_NEW_REAL_TOKEN_999",
		Ipv4Enable:  true,
		Ipv4GetType: "url",
		Ipv4Url:     "https://api.ipify.org",
		Ipv4Domains: "cf.example.net",
	}

	savePayload := map[string]interface{}{
		"Username":           boot.Username,
		"Password":           "",
		"Lang":               "ja",
		"NotAllowWanAccess":  true,
		"WebhookURL":         boot.WebhookURL,
		"WebhookRequestBody": `{"ip":"#{ipv4Addr}"}`,
		"WebhookHeaders":     "Authorization: Bearer TEST",
		"DnsConf":            []dnsConf4JS{vercelItem, newCloudflare},
	}
	bodyBytes, _ := json.Marshal(savePayload)
	origRunDNSOnce := runDNSOnce
	var runOnceCalls int
	runDNSOnce = func() { runOnceCalls++ }
	t.Cleanup(func() { runDNSOnce = origRunDNSOnce })

	sReq := httptest.NewRequest(http.MethodPost, "/save", bytes.NewReader(bodyBytes))
	sRec := httptest.NewRecorder()
	Save(sRec, sReq)
	if runOnceCalls != 1 {
		t.Fatalf("expected Save to trigger runDNSOnce once, got %d", runOnceCalls)
	}

	var saveResp map[string]string
	if err := json.Unmarshal(sRec.Body.Bytes(), &saveResp); err != nil {
		t.Fatalf("unmarshal save response failed: %v", err)
	}
	if saveResp["result"] != "ok" {
		t.Fatalf("expected save result ok, got %q", saveResp["result"])
	}

	// 3. 验证落盘后的 YAML 文件：Vercel 的真实密钥未被星号覆盖，且 YAML 中不包含任何 OrigIndex 等额外字段
	savedRawBytes, err := os.ReadFile(tmpFile)
	if err != nil {
		t.Fatalf("read saved yaml failed: %v", err)
	}
	savedYAML := string(savedRawBytes)
	if strings.Contains(strings.ToLower(savedYAML), "origindex") {
		t.Fatalf("saved YAML must not contain ephemeral OrigIndex field:\n%s", savedYAML)
	}

	reloaded, err := config.GetConfigCached()
	if err != nil {
		t.Fatalf("reload saved config failed: %v", err)
	}
	if len(reloaded.DnsConf) != 2 {
		t.Fatalf("expected 2 saved dns configs, got %d", len(reloaded.DnsConf))
	}
	if reloaded.DnsConf[0].DNS.Secret != "VercelSuperSecretTokenXYZ" {
		t.Fatalf("expected real Vercel secret preserved after deleting index 0, got %q", reloaded.DnsConf[0].DNS.Secret)
	}
	if reloaded.DnsConf[0].DNS.ExtParam != "team_abc123" || reloaded.DnsConf[0].TTL != "120" {
		t.Fatalf("unexpected Vercel fields after save: %+v", reloaded.DnsConf[0])
	}
	if reloaded.DnsConf[1].DNS.Secret != "CF_NEW_REAL_TOKEN_999" {
		t.Fatalf("expected new Cloudflare secret saved, got %q", reloaded.DnsConf[1].DNS.Secret)
	}
}

func TestUpdateRejectsGetAndDevVersion(t *testing.T) {
	t.Setenv(VersionEnv, "DEV")

	getReq := httptest.NewRequest(http.MethodGet, "/update", nil)
	getRec := httptest.NewRecorder()
	Update(getRec, getReq)

	var getRes Result
	if err := json.Unmarshal(getRec.Body.Bytes(), &getRes); err != nil {
		t.Fatalf("unmarshal GET /update result failed: %v", err)
	}
	if getRes.Code == http.StatusOK {
		t.Fatalf("expected GET /update to be rejected")
	}

	postReq := httptest.NewRequest(http.MethodPost, "/update", nil)
	postRec := httptest.NewRecorder()
	Update(postRec, postReq)

	var postRes Result
	if err := json.Unmarshal(postRec.Body.Bytes(), &postRes); err != nil {
		t.Fatalf("unmarshal POST /update result failed: %v", err)
	}
	if postRes.Code == http.StatusOK {
		t.Fatalf("expected POST /update on DEV build to return error, got OK")
	}
}

func TestPWAHeadLinksRendered(t *testing.T) {
	tmpFile := filepath.Join(t.TempDir(), ".ddns_go_config.yaml")
	resetConfigCache(t, tmpFile, "")
	t.Setenv(VersionEnv, "v7.0.8")

	for _, tc := range []struct {
		name    string
		path    string
		handler http.HandlerFunc
	}{
		{"login", "/login", Login},
		{"writing", "/", Writing},
	} {
		req := httptest.NewRequest(http.MethodGet, tc.path, nil)
		rec := httptest.NewRecorder()
		tc.handler(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("%s: expected 200, got %d", tc.name, rec.Code)
		}
		body := rec.Body.String()
		for _, expected := range []string{
			`href="./favicon.ico?v=v7.0.8"`,
			`href="./static/icon.svg?v=v7.0.8"`,
			`href="./static/apple-touch-icon.png?v=v7.0.8"`,
			`href="./static/manifest.webmanifest?v=v7.0.8"`,
			`name="theme-color"`,
		} {
			if !strings.Contains(body, expected) {
				t.Fatalf("%s HTML missing expected PWA tag %s", tc.name, expected)
			}
		}
	}
}

func TestLoginLockoutNoGoroutineLeakAndExpiry(t *testing.T) {
	tmpFile := filepath.Join(t.TempDir(), ".ddns_go_config.yaml")
	hashedPwd, err := util.HashPassword("StrongPass#2026")
	if err != nil {
		t.Fatalf("hash password failed: %v", err)
	}
	cfgYAML := "user:\n  username: admin\n  password: " + hashedPwd + "\nnotallowwanaccess: true\n"
	resetConfigCache(t, tmpFile, cfgYAML)

	ld.mu.Lock()
	origFailed := ld.failedTimes
	origUntil := ld.lockedUntil
	ld.failedTimes = 0
	ld.lockedUntil = time.Time{}
	ld.mu.Unlock()
	t.Cleanup(func() {
		ld.mu.Lock()
		ld.failedTimes = origFailed
		ld.lockedUntil = origUntil
		ld.mu.Unlock()
	})

	postLogin := func(password string) Result {
		body, _ := json.Marshal(map[string]string{"Username": "admin", "Password": password})
		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewReader(body))
		rec := httptest.NewRecorder()
		LoginFunc(rec, req)
		var res Result
		if err := json.Unmarshal(rec.Body.Bytes(), &res); err != nil {
			t.Fatalf("unmarshal login response failed: %v", err)
		}
		return res
	}

	// 5 consecutive failures trigger lockout.
	for i := range 5 {
		if res := postLogin("wrong"); res.Code == http.StatusOK {
			t.Fatalf("attempt %d unexpectedly succeeded", i+1)
		}
	}

	ld.mu.Lock()
	firstUntil := ld.lockedUntil
	ld.mu.Unlock()
	if firstUntil.IsZero() {
		t.Fatalf("expected lockedUntil to be set after 5 failed attempts")
	}

	// Repeated locked requests must not spawn goroutines or extend lockout.
	before := runtime.NumGoroutine()
	for range 10 {
		if res := postLogin("StrongPass#2026"); res.Code == http.StatusOK {
			t.Fatalf("expected locked login to be rejected")
		}
	}
	time.Sleep(20 * time.Millisecond)
	if after := runtime.NumGoroutine(); after > before {
		t.Fatalf("leaked %d goroutines during locked login requests", after-before)
	}

	ld.mu.Lock()
	afterUntil := ld.lockedUntil
	if !afterUntil.Equal(firstUntil) {
		ld.mu.Unlock()
		t.Fatalf("lockedUntil changed during lockout: got %v, want %v", afterUntil, firstUntil)
	}
	// Simulate lockout expiry; user gets one attempt and success clears state.
	ld.lockedUntil = time.Now().Add(-time.Second)
	ld.mu.Unlock()

	if res := postLogin("StrongPass#2026"); res.Code != http.StatusOK {
		t.Fatalf("expected login to succeed after lockout expired, got %+v", res)
	}
	ld.mu.Lock()
	failedAfterSuccess := ld.failedTimes
	untilAfterSuccess := ld.lockedUntil
	ld.mu.Unlock()
	if failedAfterSuccess != 0 || !untilAfterSuccess.IsZero() {
		t.Fatalf("expected lockout state cleared after success, got failed=%d until=%v", failedAfterSuccess, untilAfterSuccess)
	}
}

