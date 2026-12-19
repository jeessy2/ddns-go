const I18N_MAP = {
  'Logs': {
    'en': 'Logs',
    'zh-cn': '日志',
    'ja': 'ログ'
  },
  'Save': {
    'en': 'Save',
    'zh-cn': '保存',
    'ja': '保存'
  },
  'Config:': {
    'en': 'Config:',
    'zh-cn': '配置切换:',
    'ja': '設定切り替え:'
  },
  'Add': {
    'en': 'Add',
    'zh-cn': '添加',
    'ja': '追加'
  },
  'Rename': {
    'en': 'Rename',
    'zh-cn': '重命名',
    'ja': '名前を変更'
  },
  'RenameHelp': {
    'en': 'Enter a new name:',
    'zh-cn': '输入新名称：',
    'ja': '新しい名前を入力してください:'
  },
  'Delete': {
    'en': 'Delete',
    'zh-cn': '删除',
    'ja': '削除'
  },
  'DNS Provider': {
    'en': 'DNS Provider',
    'zh-cn': 'DNS服务商',
    'ja': 'DNS プロバイダー'
  },
  'Create AccessKey': {
    'en': 'Create AccessKey',
    'zh-cn': '创建 AccessKey',
    'ja': 'AccessKey を作成'
  },
  'Auto': {
    'en': 'Auto',
    'zh-cn': '自动',
    'ja': '自動'
  },
  '1s': {
    'en': '1s',
    'zh-cn': '1秒',
    'ja': '1秒'
  },
  '5s': {
    'en': '5s',
    'zh-cn': '5秒',
    'ja': '5秒'
  },
  '10s': {
    'en': '10s',
    'zh-cn': '10秒',
    'ja': '10秒'
  },
  '1m': {
    'en': '1m',
    'zh-cn': '1分钟',
    'ja': '1分'
  },
  '2m': {
    'en': '2m',
    'zh-cn': '2分钟',
    'ja': '2分'
  },
  '10m': {
    'en': '10m',
    'zh-cn': '10分钟',
    'ja': '10分'
  },
  '30m': {
    'en': '30m',
    'zh-cn': '30分钟',
    'ja': '30分'
  },
  '1h': {
    'en': '1h',
    'zh-cn': '1小时',
    'ja': '1時間'
  },
  'ttlHelp': {
    'en': 'You can modify it if the account supports a smaller TTL. The TTL will only be updated when the IP changes',
    'zh-cn': '如账号支持更小的 TTL, 可修改。IP 有变化时才会更新TTL',
    'ja': 'アカウントがより小さい TTL に対応している場合は変更できます。TTL は IP が変化したときにのみ更新されます'
  },
  'Enabled': {
    'en': 'Enabled',
    'zh-cn': '是否启用',
    'ja': '有効にする'
  },
  'Get IP method': {
    'en': 'Get IP method',
    'zh-cn': '获取 IP 方式',
    'ja': 'IP の取得方法'
  },
  'By api': {
    'en': 'By api',
    'zh-cn': '通过接口获取',
    'ja': 'API 経由で取得'
  },
  'By network card': {
    'en': 'By network card',
    'zh-cn': '通过网卡获取',
    'ja': 'ネットワークカード経由で取得'
  },
  'By command': {
    'en': 'By command',
    'zh-cn': '通过命令获取',
    'ja': 'コマンド経由で取得'
  },
  'Expand': {
    'en': 'Expand',
    'zh-cn': '展开',
    'ja': '展開'
  },
  'Collapse': {
    'en': 'Collapse',
    'zh-cn': '收起',
    'ja': '折りたたむ'
  },
  'domainsHelp': {
    'en': `
      Enter one domain per line.
      If the domain is unregistrable, manually separate it into a subdomain and a root domain by using a colon. e.g. <code>www:domain.example.com</code><br />

      Support for <a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/传递自定义参数">custom parameters</a> (Simplified Chinese)
    `,
    'zh-cn': `
      每行一个域名。
      如果域名不可注册，请使用冒号手动将其分为子域名和根域名。如 <code>www:domain.example.com</code><br />
      支持<a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/传递自定义参数">自定义参数</a>
    `,
    'ja': `
      1行に1つのドメインを入力してください。
      ドメインが登録できない場合は、コロンを使ってサブドメインとルートドメインに手動で分けてください。例: <code>www:domain.example.com</code><br />

      <a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/传递自定义参数">カスタムパラメータ</a>（簡体字中国語）に対応しています
    `
  },
  'Regular exp.': {
    'en': 'Regular exp.',
    'zh-cn': '匹配正则表达式',
    'ja': '正規表現'
  },
  'regHelp': {
    'en': 'You can use @1 to specify the first IPv6 address, @2 to specify the second IPv6 address... You can also use regular expressions to match the specified IPv6 address, leave it blank to disable it',
    'zh-cn': '可使用 @1 指定第一个IPv6地址, @2 指定第二个IPv6地址... 也可使用正则表达式匹配指定的IPv6地址, 留空则不启用',
    'ja': '@1 で最初の IPv6 アドレス、@2 で2番目の IPv6 アドレスを指定できます... 正規表現を使って特定の IPv6 アドレスにマッチさせることもできます。無効にする場合は空欄にしてください'
  },
  'Others': {
    'en': 'Others',
    'zh-cn': '其他',
    'ja': 'その他'
  },
  'Deny from WAN': {
    'en': 'Deny from WAN',
    'zh-cn': '禁止公网访问',
    'ja': 'WAN からのアクセスを禁止'
  },
  'NotAllowWanAccessHelp': {
    'en': 'Enable to deny access from the public network',
    'zh-cn': '启用后禁止从公网访问此页面',
    'ja': '有効にすると、パブリックネットワークからこのページへのアクセスを禁止します'
  },
  'Username': {
    'en': 'Username',
    'zh-cn': '用户名',
    'ja': 'ユーザー名'
  },
  'accountHelp': {
    'en': 'Username/Password is required',
    'zh-cn': '必须输入用户名/密码',
    'ja': 'ユーザー名/パスワードは必須です'
  },
  'passwordHelp': {
    'en': 'If you need to change the password, please enter it here',
    'zh-cn': '如需修改密码，请在此处输入新密码',
    'ja': 'パスワードを変更する場合は、ここに新しいパスワードを入力してください'
  },
  'Password': {
    'en': 'Password',
    'zh-cn': '密码',
    'ja': 'パスワード'
  },
  'WebhookURLHelp': {
    'en': `
      <a
        target="blank"
        href="https://github.com/jeessy2/ddns-go/blob/master/README_EN.md#webhook"
      >Click to get more info</a
      ><br />
      Support variables #{ipv4Addr}, #{ipv4Result},
      #{ipv4Domains}, #{ipv6Addr}, #{ipv6Result}, #{ipv6Domains}, #{timestamp}
    `,
    'zh-cn': `
      <a target="blank" href="https://github.com/jeessy2/ddns-go#webhook">点击参考官方 Webhook 说明</a>
      <br />
      支持的变量 #{ipv4Addr}, #{ipv4Result}, #{ipv4Domains}, #{ipv6Addr}, #{ipv6Result}, #{ipv6Domains}, #{timestamp}
    `,
    'ja': `
      <a
        target="blank"
        href="https://github.com/jeessy2/ddns-go/blob/master/README_EN.md#webhook"
      >詳しくはこちら</a
      ><br />
      対応する変数 #{ipv4Addr}, #{ipv4Result},
      #{ipv4Domains}, #{ipv6Addr}, #{ipv6Result}, #{ipv6Domains}, #{timestamp}
    `
  },
  'WebhookRequestBodyHelp': {
    'en': 'If RequestBody is empty, it is a GET request, otherwise it is a POST request. Supported variables are the same as above',
    'zh-cn': '如果 RequestBody 为空, 则为 GET 请求, 否则为 POST 请求。支持的变量同上',
    'ja': 'RequestBody が空の場合は GET リクエスト、そうでない場合は POST リクエストになります。対応する変数は上記と同じです'
  },
  'WebhookHeadersHelp': {
    'en': 'One header per line, such as: Authorization: Bearer API_KEY',
    'zh-cn': '一行一个Header, 如: Authorization: Bearer API_KEY',
    'ja': '1行に1つのヘッダーを記述します。例: Authorization: Bearer API_KEY'
  },
  'Try it': {
    'en': 'Try it',
    'zh-cn': '模拟测试Webhook',
    'ja': 'Webhook をテスト'
  },
  'Clear': {
    'en': 'Clear',
    'zh-cn': '清空',
    'ja': 'クリア'
  },
  'OK': {
    'en': 'OK',
    'zh-cn': '确定',
    'ja': 'OK'
  },
  'languageSelectTooltip': {
    'en': 'Select language',
    'zh-cn': '选择语言',
    'ja': '言語を選択'
  },
  "Ipv4UrlHelp": {
    'en': "https://api.ipify.org, https://ddns.oray.com/checkip, https://ip.3322.net, https://v4.yinghualuo.cn/bejson, https://myip.ipip.net",
    'zh-cn': "https://ddns.oray.com/checkip, https://ip.3322.net, https://v4.yinghualuo.cn/bejson, https://myip.ipip.net",
    'ja': 'https://api.ipify.org, https://ddns.oray.com/checkip, https://ip.3322.net, https://v4.yinghualuo.cn/bejson, https://myip.ipip.net'
  },
  "Ipv6UrlHelp": {
    'en': "https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson",
    'zh-cn': "https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson",
    'ja': 'https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson'
  },
  "Ipv4NetInterfaceHelp": {
    'en': "Get IPv4 address through network card",
    'zh-cn': "通过网卡获取IPv4",
    'ja': 'ネットワークカード経由で IPv4 アドレスを取得'
  },
  "Ipv6NetInterfaceHelp": {
    'en': "If you do not specify a matching regular expression, the first IPv6 address will be used by default",
    'zh-cn': "如不指定匹配正则表达式，将默认使用第一个 IPv6 地址",
    'ja': 'マッチ用の正規表現を指定しない場合、デフォルトで最初の IPv6 アドレスが使用されます'
  },
  "Ipv4CmdHelp": {
    'en': "Get IPv4 through command, only use the first matching IPv4 address of standard output(stdout). Such as: ip -4 addr show eth1",
    'zh-cn': `
      通过命令获取IPv4, 仅使用标准输出(stdout)的第一个匹配的 IPv4 地址。如: ip -4 addr show eth1
      <a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/通过命令获取IP参考">点击参考更多</a>
    `,
    'ja': `
      コマンド経由で IPv4 を取得します。標準出力（stdout）の最初のマッチした IPv4 アドレスのみを使用します。例: ip -4 addr show eth1
      <a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/通过命令获取IP参考">詳しくはこちら</a>
    `
  },
  "Ipv6CmdHelp": {
    'en': "Get IPv6 through command, only use the first matching IPv6 address of standard output(stdout). Such as: ip -6 addr show eth1",
    'zh-cn': `
      通过命令获取IPv6, 仅使用标准输出(stdout)的第一个匹配的 IPv6 地址。如: ip -6 addr show eth1
      <a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/通过命令获取IP参考">点击参考更多</a>
    `,
    'ja': `
      コマンド経由で IPv6 を取得します。標準出力（stdout）の最初のマッチした IPv6 アドレスのみを使用します。例: ip -6 addr show eth1
      <a target="blank" href="https://github.com/jeessy2/ddns-go/wiki/通过命令获取IP参考">詳しくはこちら</a>
    `
  },
  "NetInterfaceEmptyHelp": {
    'en': '<span style="color: red">No available network card found</span>',
    'zh-cn': '<span style="color: red">没有找到可用的网卡</span>',
    'ja': '<span style="color: red">利用可能なネットワークカードが見つかりません</span>'
  },
  "Http Interface": {
    'en': 'Http Interface',
    'zh-cn': 'HTTP 请求网卡',
    'ja': 'HTTP リクエスト用インターフェース'
  },
  "Default": {
    'en': 'Default',
    'zh-cn': '默认',
    'ja': 'デフォルト'
  },
  "HttpInterfaceHelp": {
    'en': 'Bind HTTP requests to a specific network interface (similar to curl --interface). Leave empty to use the default.',
    'zh-cn': '发送 HTTP 请求时绑定指定网卡（类似 curl --interface）。留空则使用默认网卡。',
    'ja': 'HTTP リクエストを指定したネットワークインターフェースにバインドします（curl --interface と同様）。空欄の場合はデフォルトのインターフェースを使用します。'
  },
  "Login": {
    'en': 'Login',
    'zh-cn': '登录',
    'ja': 'ログイン'
  },
  "LoginInit": {
    'en': 'Login and configure as an administrator account',
    'zh-cn': '登录并配置为管理员账号',
    'ja': '管理者アカウントとしてログインし、設定する'
  },
  "Logout": {
    'en': 'Logout',
    'zh-cn': '注销',
    'ja': 'ログアウト'
  },
  "webhookTestTooltip": {
    'en': 'Send a fake data to the Webhook URL immediately to test if the Webhook is working properly',
    'zh-cn': '立即发送一条假数据到Webhook URL，用于测试Webhook是否正常工作',
    'ja': 'ダミーデータを Webhook URL に即座に送信し、Webhook が正常に動作するかテストします'
  },
  "themeTooltip": {
    'en': 'Click: Switch theme<br>Long press: Restore auto mode',
    'zh-cn': '单击：切换明暗主题<br>长按：恢复自动跟随系统',
    'ja': 'クリック: テーマを切り替え<br>長押し: 自動モードに戻す'
  },
  "extParamHelp": {
    'en': 'Optional. If you are using a Vercel Team account, please fill in the Team ID',
    'zh-cn': '可选项，如果您使用的是 Vercel 团队账户，请填写团队 ID',
    'ja': '任意項目です。Vercel のチームアカウントを使用している場合は、チーム ID を入力してください'
  },
};

const getCurrentLang = () => {
  const serverLang = window.__DDNS_GO_LANG__;
  if (serverLang) {
    return String(serverLang).replaceAll('_', '-').toLowerCase();
  }
  return localStorage.getItem('lang') || (navigator.language || navigator.browserLanguage).replaceAll('_', '-').toLowerCase();
};

const getLocalLang = (langs) => {
  const langValue = getCurrentLang();
  if (langs.includes(langValue)) {
    return langValue;
  }
  if (langs.includes(langValue.split('-')[0])) {
    return langValue.split('-')[0];
  }
  for (const l of langs) {
    if (l.split('-')[0] === langValue.split('-')[0]) {
      return l;
    }
  }
  return 'en';
}

const i18n = (keyOrLangDict) => {
  let key = keyOrLangDict;
  let langDict = keyOrLangDict;
  if (typeof keyOrLangDict === 'string') {
    langDict = I18N_MAP[keyOrLangDict];
  } else {
    key = null;
  }
  if (!langDict) {
    console.warn(`i18n: No translation for key "${key}"`);
    return key;
  }
  const lang = getLocalLang(Object.keys(langDict));
  if (lang in langDict) {
    return langDict[lang];
  }
  console.warn(`i18n: No such language "${lang}" in langDict ${langDict}`);
  return key;
}

const convertDom = (dom = document) => {
  dom.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    el.textContent = i18n(key);
  });
  dom.querySelectorAll('[data-i18n-html]').forEach(el => {
    const key = el.dataset.i18nHtml;
    el.innerHTML = i18n(key);
  });
  dom.querySelectorAll('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(',').forEach(item => {
      let [attr, key] = item.split(':');
      attr = attr.trim();
      key = key || el.getAttribute(attr);
      el.setAttribute(attr, i18n(key));
    });
  });
}

document.addEventListener('DOMContentLoaded', () => { convertDom(); });
