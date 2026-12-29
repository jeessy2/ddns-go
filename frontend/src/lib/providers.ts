export type LangDict = {
  en: string;
  "zh-cn"?: string;
  ja?: string;
};

export interface DnsProviderMeta {
  key: string;
  name: LangDict;
  idLabel: string;
  secretLabel: string;
  helpHtml: LangDict;
  extParamLabel?: string;
  extParamHelpHtml?: LangDict;
  extParamPlaceholder?: string;
}

export const DNS_PROVIDERS: Record<string, DnsProviderMeta> = {
  alidns: {
    key: "alidns",
    name: { en: "Aliyun", "zh-cn": "阿里云", ja: "Aliyun (アリババクラウド)" },
    idLabel: "AccessKey ID",
    secretLabel: "AccessKey Secret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://ram.console.aliyun.com/manage/ak?spm=5176.12818093.nav-right.dak.488716d0mHaMgg'>Create AccessKey</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://ram.console.aliyun.com/manage/ak?spm=5176.12818093.nav-right.dak.488716d0mHaMgg'>创建 AccessKey</a>",
      ja: "<a target='_blank' rel='noreferrer' href='https://ram.console.aliyun.com/manage/ak?spm=5176.12818093.nav-right.dak.488716d0mHaMgg'>AccessKey を作成</a>",
    },
  },
  aliesa: {
    key: "aliesa",
    name: { en: "Aliyun ESA", "zh-cn": "阿里云 ESA", ja: "Aliyun ESA" },
    idLabel: "AccessKey ID",
    secretLabel: "AccessKey Secret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://ram.console.aliyun.com/manage/ak?spm=5176.12818093.nav-right.dak.488716d0mHaMgg'>Create AccessKey</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://ram.console.aliyun.com/manage/ak?spm=5176.12818093.nav-right.dak.488716d0mHaMgg'>创建 AccessKey</a>",
      ja: "<a target='_blank' rel='noreferrer' href='https://ram.console.aliyun.com/manage/ak?spm=5176.12818093.nav-right.dak.488716d0mHaMgg'>AccessKey を作成</a>",
    },
  },
  tencentcloud: {
    key: "tencentcloud",
    name: { en: "Tencent", "zh-cn": "腾讯云", ja: "Tencent Cloud" },
    idLabel: "SecretId",
    secretLabel: "SecretKey",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.dnspod.cn/account/token/apikey'>Create AccessKey</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.dnspod.cn/account/token/apikey'>创建腾讯云 API 密钥</a>",
      ja: "<a target='_blank' rel='noreferrer' href='https://console.dnspod.cn/account/token/apikey'>API キーを作成</a>",
    },
  },
  dnspod: {
    key: "dnspod",
    name: { en: "DnsPod" },
    idLabel: "ID",
    secretLabel: "Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.dnspod.cn/account/token/token'>Create Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.dnspod.cn/account/token/token'>创建 DNSPod Token</a>",
      ja: "<a target='_blank' rel='noreferrer' href='https://console.dnspod.cn/account/token/token'>DNSPod トークンを作成</a>",
    },
  },
  cloudflare: {
    key: "cloudflare",
    name: { en: "Cloudflare" },
    idLabel: "",
    secretLabel: "Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://dash.cloudflare.com/profile/api-tokens'>Create Token -> Edit Zone DNS (Use template)</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://dash.cloudflare.com/profile/api-tokens'>创建令牌 -> 编辑区域 DNS (使用模板)</a>",
      ja: "<a target='_blank' rel='noreferrer' href='https://dash.cloudflare.com/profile/api-tokens'>トークンを作成 -> ゾーン DNS を編集 (テンプレートを使用)</a>",
    },
  },
  huaweicloud: {
    key: "huaweicloud",
    name: { en: "Huawei", "zh-cn": "华为云", ja: "Huawei Cloud" },
    idLabel: "Access Key Id",
    secretLabel: "Secret Access Key",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.huaweicloud.com/iam/?locale=zh-cn#/mine/accessKey'>Create</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.huaweicloud.com/iam/?locale=zh-cn#/mine/accessKey'>新增访问密钥</a>",
      ja: "<a target='_blank' rel='noreferrer' href='https://console.huaweicloud.com/iam/?locale=zh-cn#/mine/accessKey'>アクセスキーを作成</a>",
    },
  },
  callback: {
    key: "callback",
    name: { en: "Callback", "zh-cn": "Callback", ja: "Callback" },
    idLabel: "URL",
    secretLabel: "RequestBody",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://github.com/jeessy2/ddns-go/blob/master/README_EN.md#callback'>Callback</a> Support variables <code>#{ip}</code>, <code>#{domain}</code>, <code>#{recordType}</code>, <code>#{ttl}</code>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://github.com/jeessy2/ddns-go#callback'>自定义回调</a> 支持的变量 <code>#{ip}</code>, <code>#{domain}</code>, <code>#{recordType}</code>, <code>#{ttl}</code>",
      ja: "<a target='_blank' rel='noreferrer' href='https://github.com/jeessy2/ddns-go/blob/master/README_EN.md#callback'>カスタムコールバック</a> 対応変数 <code>#{ip}</code>, <code>#{domain}</code>, <code>#{recordType}</code>, <code>#{ttl}</code>",
    },
  },
  baiducloud: {
    key: "baiducloud",
    name: { en: "Baidu", "zh-cn": "百度云", ja: "Baidu Cloud" },
    idLabel: "AccessKey ID",
    secretLabel: "AccessKey Secret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.bce.baidu.com/iam/?_=1651763238057#/iam/accesslist'>Create AccessKey</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.bce.baidu.com/iam/?_=1651763238057#/iam/accesslist'>创建 AccessKey</a>",
    },
  },
  porkbun: {
    key: "porkbun",
    name: { en: "Porkbun" },
    idLabel: "API Key",
    secretLabel: "Secret Key",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://porkbun.com/account/api'>Create Access</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://porkbun.com/account/api'>创建 Access</a>",
    },
  },
  godaddy: {
    key: "godaddy",
    name: { en: "GoDaddy" },
    idLabel: "",
    secretLabel: "Personal Access Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://developer.godaddy.com/keys'>Create a Personal Access Token</a><br/><span>Requires scopes: <code>domains.domain:read</code> and <code>domains.dns:update</code>. The v1 Key/Secret (sso-key) no longer works.</span>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://developer.godaddy.com/keys'>创建 Personal Access Token</a><br/><span>需要 scopes：<code>domains.domain:read</code> 和 <code>domains.dns:update</code>。v1 Key/Secret (sso-key) 已不再可用。</span>",
    },
  },
  namecheap: {
    key: "namecheap",
    name: { en: "Namecheap" },
    idLabel: "",
    secretLabel: "Password",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://www.namecheap.com/support/knowledgebase/article.aspx/36/11/how-do-i-start-using-dynamic-dns/'>How to get started</a> <span class='text-destructive font-medium'>Namecheap DDNS does not support updating IPv6</span>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://www.namecheap.com/support/knowledgebase/article.aspx/36/11/how-do-i-start-using-dynamic-dns/'>开启 Namecheap 动态域名解析</a> <span class='text-destructive font-medium'>Namecheap DDNS 不支持更新 IPv6</span>",
    },
  },
  namesilo: {
    key: "namesilo",
    name: { en: "NameSilo" },
    idLabel: "",
    secretLabel: "Password",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://www.namesilo.com/account/api-manager'>How to get started</a> <b>Please note that the TTL of namesilo is at least 1 hour</b>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://www.namesilo.com/account/api-manager'>开启 NameSilo 动态域名解析</a> <b>请注意 NameSilo 的 TTL 最低 1 小时</b>",
    },
  },
  vercel: {
    key: "vercel",
    name: { en: "Vercel" },
    idLabel: "",
    secretLabel: "Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://vercel.com/account/tokens'>Create Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://vercel.com/account/tokens'>创建令牌</a>",
    },
    extParamLabel: "Team ID",
    extParamPlaceholder: "team_xxxxxx",
    extParamHelpHtml: {
      en: "Optional. If you are using a Vercel Team account, please fill in the Team ID",
      "zh-cn": "可选项，如果您使用的是 Vercel 团队账户，请填写团队 ID",
      ja: "任意項目です。Vercel のチームアカウントを使用している場合は、チーム ID を入力してください",
    },
  },
  dynadot: {
    key: "dynadot",
    name: { en: "Dynadot" },
    idLabel: "",
    secretLabel: "Password",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://www.dynadot.com/community/help/question/enable-DDNS'>How to get started</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://www.dynadot.com/community/help/question/enable-DDNS'>开启 Dynadot 动态域名解析</a>",
    },
  },
  trafficroute: {
    key: "trafficroute",
    name: { en: "TrafficRoute", "zh-cn": "火山引擎", ja: "TrafficRoute" },
    idLabel: "AccessKey",
    secretLabel: "SecretAccessKey",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.volcengine.com/iam/keymanage/'>Create AccessKey</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.volcengine.com/iam/keymanage/'>创建火山引擎 API 密钥</a>",
    },
  },
  dynv6: {
    key: "dynv6",
    name: { en: "Dynv6" },
    idLabel: "",
    secretLabel: "Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://dynv6.com/keys'>Create Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://dynv6.com/keys'>创建令牌</a>",
    },
  },
  spaceship: {
    key: "spaceship",
    name: { en: "Spaceship" },
    idLabel: "API Key",
    secretLabel: "API Secret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://www.spaceship.com/application/api-manager/'>Create API Key</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://www.spaceship.com/application/api-manager/'>创建 API 密钥</a>",
    },
  },
  dnsla: {
    key: "dnsla",
    name: { en: "Dnsla", "zh-cn": "Dnsla" },
    idLabel: "APIID",
    secretLabel: "API密钥",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.dns.la/login?aksk=1'>Create AccessKey</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.dns.la/login?aksk=1'>创建 AccessKey</a>",
    },
  },
  nowcn: {
    key: "nowcn",
    name: { en: "Nowcn", "zh-cn": "时代互联" },
    idLabel: "AccessInstanceID",
    secretLabel: "AccessKeySecret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://help.now.cn/domain/resolve/20250703105121/'>AccessKeySecret</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://help.now.cn/domain/resolve/20250703105121/'>获取 AccessKeySecret</a>",
    },
  },
  eranet: {
    key: "eranet",
    name: { en: "Eranet", "zh-cn": "Eranet" },
    idLabel: "AccessInstanceID",
    secretLabel: "AccessKeySecret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://help.eranet.com/domain/resolve/20260407170013/'>AccessKeySecret</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://help.eranet.com/domain/resolve/20260407170013/'>获取 AccessKeySecret</a>",
    },
  },
  tnethk: {
    key: "tnethk",
    name: { en: "Tnethk", "zh-cn": "Tnethk" },
    idLabel: "AccessInstanceID",
    secretLabel: "AccessKeySecret",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://help.tnet.hk/domain/resolve/20260407165549/'>AccessKeySecret</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://help.tnet.hk/domain/resolve/20260407165549/'>获取 AccessKeySecret</a>",
    },
  },
  gcore: {
    key: "gcore",
    name: { en: "Gcore" },
    idLabel: "",
    secretLabel: "API Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://portal.gcore.com/accounts/profile/api-tokens/create'>Create API Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://portal.gcore.com/accounts/profile/api-tokens/create'>创建 API Token</a>",
    },
  },
  edgeone: {
    key: "edgeone",
    name: { en: "EdgeOne", "zh-cn": "EdgeOne" },
    idLabel: "SecretId",
    secretLabel: "SecretKey",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://console.cloud.tencent.com/cam/capi'>Create AccessKey</a><br/>Origin group mode: append <code>?GroupId=origin-xxx</code> or <code>?OriginGroupName=your-group</code> to the domain entry.",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://console.cloud.tencent.com/cam/capi'>创建腾讯云 API 密钥</a><br/>源站组模式：在域名后追加 <code>?GroupId=origin-xxx</code> 或 <code>?OriginGroupName=your-group</code>。",
    },
  },
  nsone: {
    key: "nsone",
    name: { en: "IBM NS1 Connect", "zh-cn": "IBM NS1 Connect" },
    idLabel: "",
    secretLabel: "API Key",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://my.nsone.net/#/account/settings/keys'>Create API Key</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://my.nsone.net/#/account/settings/keys'>创建 API 密钥</a>",
    },
  },
  name_com: {
    key: "name_com",
    name: { en: "name.com", "zh-cn": "name.com" },
    idLabel: "username",
    secretLabel: "token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://www.name.com/zh-cn/account/settings/api'>name.com Create API Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://www.name.com/zh-cn/account/settings/api'>name.com 创建 API Token</a>",
    },
  },
  rainyun: {
    key: "rainyun",
    name: { en: "Rainyun", "zh-cn": "雨云" },
    idLabel: "Domain ID",
    secretLabel: "API Key",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://app.rainyun.com/apps/domain/manage'>Get Domain ID</a> · <a target='_blank' rel='noreferrer' href='https://app.rainyun.com/account/settings/api-key'>Get API Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://app.rainyun.com/apps/domain/manage'>获取 Domain ID</a> · <a target='_blank' rel='noreferrer' href='https://app.rainyun.com/account/settings/api-key'>获取 API Token</a>",
    },
  },
  hipmdnsmgr: {
    key: "hipmdnsmgr",
    name: { en: "HiPM DNSMgr", "zh-cn": "HiPM DNSMgr" },
    idLabel: "Base URL",
    secretLabel: "API Token",
    helpHtml: {
      en: "Enter your DNSMgr URL (e.g., <code>http://localhost:3001</code>) and API Token. Create token in DNSMgr Settings &gt; API Tokens.",
      "zh-cn": "输入 DNSMgr 地址（如 <code>http://localhost:3001</code>）和 API Token。在 DNSMgr 设置 &gt; API Token 中创建令牌。",
    },
  },
  cloudns: {
    key: "cloudns",
    name: { en: "ClouDNS" },
    idLabel: "auth-id",
    secretLabel: "auth-password",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://www.cloudns.net/wiki/article/42/'>Create API user</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://www.cloudns.net/wiki/article/42/'>创建 API 用户</a>",
    },
  },
  desec: {
    key: "desec",
    name: { en: "deSEC" },
    idLabel: "",
    secretLabel: "Token",
    helpHtml: {
      en: "<a target='_blank' rel='noreferrer' href='https://desec.io/tokens'>Create Token</a>",
      "zh-cn": "<a target='_blank' rel='noreferrer' href='https://desec.io/tokens'>创建令牌</a>",
    },
  },
};

export const DNS_PROVIDER_LIST = Object.values(DNS_PROVIDERS);
