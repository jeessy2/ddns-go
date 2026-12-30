import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { docs } from "./website";
import type { LangDict } from "./providers";

export type UILang = "zh" | "en" | "ja";

export const I18N_MAP: Record<string, LangDict> = {
  Website: { en: "Website", "zh-cn": "官网", ja: "公式サイト" },
  Docs: { en: "Docs", "zh-cn": "使用文档", ja: "ドキュメント" },
  SetupGuide: { en: "Setup guide", "zh-cn": "配置指南", ja: "設定ガイド" },
  Logs: { en: "Logs", "zh-cn": "日志", ja: "ログ" },
  Save: { en: "Save", "zh-cn": "保存", ja: "保存" },
  Saving: { en: "Saving...", "zh-cn": "保存中...", ja: "保存中..." },
  SavedSuccess: { en: "Successfully saved", "zh-cn": "保存成功", ja: "保存しました" },
  UnsavedChanges: { en: "Unsaved changes", "zh-cn": "有未保存的更改", ja: "未保存の変更があります" },
  "Config:": { en: "Config:", "zh-cn": "配置切换:", ja: "設定切り替え:" },
  Add: { en: "Add", "zh-cn": "添加", ja: "追加" },
  Rename: { en: "Rename", "zh-cn": "重命名", ja: "名前を変更" },
  RenameHelp: { en: "Enter a new name:", "zh-cn": "输入新名称：", ja: "新しい名前を入力してください:" },
  RenameDesc: {
    en: "Give this DNS profile a descriptive name to distinguish multiple domains or accounts.",
    "zh-cn": "为当前 DNS 配置设置一个便于识别的名称（留空则显示默认编号与服务商名）。",
    ja: "複数のドメインやアカウントを区別しやすい名前を設定してください。",
  },
  Delete: { en: "Delete", "zh-cn": "删除", ja: "削除" },
  Cancel: { en: "Cancel", "zh-cn": "取消", ja: "キャンセル" },
  "DNS Provider": { en: "DNS Provider", "zh-cn": "DNS服务商", ja: "DNS プロバイダー" },
  SearchProvider: {
    en: "Filter DNS provider...",
    "zh-cn": "搜索 DNS 服务商...",
    ja: "プロバイダーを検索...",
  },
  NoProviderFound: {
    en: "No matching DNS provider",
    "zh-cn": "未找到匹配的 DNS 服务商",
    ja: "一致するプロバイダーが見つかりません",
  },
  Auto: { en: "Auto", "zh-cn": "自动", ja: "自動" },
  "1s": { en: "1s", "zh-cn": "1秒", ja: "1秒" },
  "5s": { en: "5s", "zh-cn": "5秒", ja: "5秒" },
  "10s": { en: "10s", "zh-cn": "10秒", ja: "10秒" },
  "1m": { en: "1m", "zh-cn": "1分钟", ja: "1分" },
  "2m": { en: "2m", "zh-cn": "2分钟", ja: "2分" },
  "10m": { en: "10m", "zh-cn": "10分钟", ja: "10分" },
  "30m": { en: "30m", "zh-cn": "30分钟", ja: "30分" },
  "1h": { en: "1h", "zh-cn": "1小时", ja: "1時間" },
  ttlHelp: {
    en: "You can modify it if the account supports a smaller TTL. The TTL will only be updated when the IP changes",
    "zh-cn": "如账号支持更小的 TTL, 可修改。IP 有变化时才会更新TTL",
    ja: "アカウントがより小さい TTL に対応している場合は変更できます。TTL は IP が変化したときにのみ更新されます",
  },
  Enabled: { en: "Enabled", "zh-cn": "是否启用", ja: "有効にする" },
  DisabledState: { en: "Disabled", "zh-cn": "未启用", ja: "無効" },
  "Get IP method": { en: "Get IP method", "zh-cn": "获取 IP 方式", ja: "IP の取得方法" },
  "By api": { en: "By API", "zh-cn": "通过接口获取", ja: "API 経由で取得" },
  "By network card": { en: "By network card", "zh-cn": "通过网卡获取", ja: "ネットワークカード経由" },
  "By command": { en: "By command", "zh-cn": "通过命令获取", ja: "コマンド経由" },
  Domains: { en: "Domains", "zh-cn": "Domains (域名列表)", ja: "Domains (ドメイン一覧)" },
  Expand: { en: "Expand", "zh-cn": "展开", ja: "展開" },
  Collapse: { en: "Collapse", "zh-cn": "收起", ja: "折りたたむ" },
  domainsHelp: {
    en: `Enter one domain per line. If the domain is unregistrable, manually separate it into a subdomain and a root domain using a colon, e.g. <code>www:domain.example.com</code>.<br />Support for <a target="_blank" rel="noreferrer" href="${docs("en")}/configuration#parameters">custom parameters</a>.`,
    "zh-cn": `每行一个域名。如果域名不可注册，请使用冒号手动将其分为子域名和根域名，如 <code>www:domain.example.com</code>。<br />支持 <a target="_blank" rel="noreferrer" href="${docs("zh")}/configuration#parameters">传递自定义参数</a>。`,
    ja: `1行に1つのドメインを入力してください。ドメインが登録できない場合は、コロンを使ってサブドメインとルートドメインに手動で分けてください。例: <code>www:domain.example.com</code><br /><a target="_blank" rel="noreferrer" href="${docs("ja")}/configuration#parameters">カスタムパラメータ</a>（英語）に対応しています。`,
  },
  "Regular exp.": { en: "Regular exp.", "zh-cn": "匹配正则表达式", ja: "正規表現" },
  regHelp: {
    en: "You can use @1 to specify the first IPv6 address, @2 to specify the second IPv6 address... You can also use regular expressions to match the specified IPv6 address, leave it blank to disable it",
    "zh-cn": "可使用 @1 指定第一个IPv6地址, @2 指定第二个IPv6地址... 也可使用正则表达式匹配指定的IPv6地址, 留空则不启用",
    ja: "@1 で最初の IPv6 アドレス、@2 で2番目の IPv6 アドレスを指定できます... 正規表現を使って特定の IPv6 アドレスにマッチさせることもできます。無効にする場合は空欄にしてください",
  },
  Others: { en: "Others", "zh-cn": "其他设置", ja: "その他" },
  "Deny from WAN": { en: "Deny from WAN", "zh-cn": "禁止公网访问", ja: "WAN からのアクセスを禁止" },
  NotAllowWanAccessHelp: {
    en: "Enable to deny access from the public network",
    "zh-cn": "启用后禁止从公网访问此页面",
    ja: "有効にすると、パブリックネットワークからこのページへのアクセスを禁止します",
  },
  Username: { en: "Username", "zh-cn": "用户名", ja: "ユーザー名" },
  accountHelp: {
    en: "Username/Password is required",
    "zh-cn": "必须输入用户名/密码",
    ja: "ユーザー名/パスワードは必須です",
  },
  passwordHelp: {
    en: "If you need to change the password, please enter it here",
    "zh-cn": "如需修改密码，请在此处输入新密码（留空则保持原密码不变）",
    ja: "パスワードを変更する場合は、ここに新しいパスワードを入力してください",
  },
  Password: { en: "Password", "zh-cn": "密码", ja: "パスワード" },
  WebhookURLHelp: {
    en: `<a target="_blank" rel="noreferrer" href="${docs("en")}/webhook">Official Webhook Documentation</a><br />Supported variables: <code>#{ipv4Addr}</code> <code>#{ipv4Result}</code> <code>#{ipv4Domains}</code> <code>#{ipv6Addr}</code> <code>#{ipv6Result}</code> <code>#{ipv6Domains}</code> <code>#{timestamp}</code>`,
    "zh-cn": `<a target="_blank" rel="noreferrer" href="${docs("zh")}/webhook">点击参考官方 Webhook 说明</a><br />支持的变量：<code>#{ipv4Addr}</code> <code>#{ipv4Result}</code> <code>#{ipv4Domains}</code> <code>#{ipv6Addr}</code> <code>#{ipv6Result}</code> <code>#{ipv6Domains}</code> <code>#{timestamp}</code>`,
    ja: `<a target="_blank" rel="noreferrer" href="${docs("ja")}/webhook">公式 Webhook ドキュメント</a><br />対応変数: <code>#{ipv4Addr}</code> <code>#{ipv4Result}</code> <code>#{ipv4Domains}</code> <code>#{ipv6Addr}</code> <code>#{ipv6Result}</code> <code>#{ipv6Domains}</code> <code>#{timestamp}</code>`,
  },
  WebhookRequestBodyHelp: {
    en: "If RequestBody is empty, it sends a GET request; otherwise it sends a POST request. Supported variables are the same as above.",
    "zh-cn": "如果 RequestBody 为空, 则为 GET 请求, 否则为 POST 请求。支持的变量同上",
    ja: "RequestBody が空の場合は GET リクエスト、そうでない場合は POST リクエストになります。対応する変数は上記と同じです",
  },
  WebhookHeadersHelp: {
    en: "One header per line, such as: Authorization: Bearer API_KEY",
    "zh-cn": "一行一个 Header, 如: Authorization: Bearer API_KEY",
    ja: "1行に1つのヘッダーを記述します。例: Authorization: Bearer API_KEY",
  },
  "Try it": { en: "Try it", "zh-cn": "模拟测试Webhook", ja: "Webhook をテスト" },
  Clear: { en: "Clear", "zh-cn": "清空", ja: "クリア" },
  OK: { en: "OK", "zh-cn": "确定", ja: "OK" },
  languageSelectTooltip: { en: "Select language", "zh-cn": "选择语言", ja: "言語を選択" },
  Ipv4UrlHelp: {
    en: "Multiple URLs separated by commas, e.g. https://api.ipify.org, https://ddns.oray.com/checkip, https://ip.3322.net, https://4.ipw.cn",
    "zh-cn": "多个接口用英文逗号分隔，如 https://ddns.oray.com/checkip, https://ip.3322.net, https://4.ipw.cn, https://v4.yinghualuo.cn/bejson",
    ja: "カンマ区切りで複数指定可能: https://api.ipify.org, https://ddns.oray.com/checkip, https://ip.3322.net",
  },
  Ipv6UrlHelp: {
    en: "Multiple URLs separated by commas, e.g. https://api64.ipify.org, https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn",
    "zh-cn": "多个接口用英文逗号分隔，如 https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson",
    ja: "カンマ区切りで複数指定可能: https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn",
  },
  Ipv4NetInterfaceHelp: {
    en: "Get IPv4 address directly from local network interface",
    "zh-cn": "通过本机网卡直接获取 IPv4 地址",
    ja: "ネットワークカード経由で IPv4 アドレスを取得",
  },
  Ipv6NetInterfaceHelp: {
    en: "If you do not specify a matching regular expression, the first IPv6 address will be used by default",
    "zh-cn": "如不指定匹配正则表达式，将默认使用第一个 IPv6 地址",
    ja: "マッチ用の正規表現を指定しない場合、デフォルトで最初の IPv6 アドレスが使用されます",
  },
  Ipv4CmdHelp: {
    en: `Use the first matching IPv4 address in the command output. Example <code>ip -4 -o addr show dev eth0 scope global</code> <a target="_blank" rel="noreferrer" href="${docs("en")}/ip#command">Learn more</a>`,
    "zh-cn": `使用命令输出中第一个匹配的 IPv4 地址。例如 <code>ip -4 -o addr show dev eth0 scope global</code> <a target="_blank" rel="noreferrer" href="${docs("zh")}/ip#command">点击参考更多</a>`,
    ja: `コマンドの出力で最初に一致する IPv4 アドレスを使用します。例 <code>ip -4 -o addr show dev eth0 scope global</code> <a target="_blank" rel="noreferrer" href="${docs("ja")}/ip#command">詳しくはこちら</a>`,
  },
  Ipv6CmdHelp: {
    en: `Use the first matching IPv6 address in the command output. Example <code>ip -6 -o addr show dev eth0 scope global</code> <a target="_blank" rel="noreferrer" href="${docs("en")}/ip#command">Learn more</a>`,
    "zh-cn": `使用命令输出中第一个匹配的 IPv6 地址。例如 <code>ip -6 -o addr show dev eth0 scope global</code> <a target="_blank" rel="noreferrer" href="${docs("zh")}/ip#command">点击参考更多</a>`,
    ja: `コマンドの出力で最初に一致する IPv6 アドレスを使用します。例 <code>ip -6 -o addr show dev eth0 scope global</code> <a target="_blank" rel="noreferrer" href="${docs("ja")}/ip#command">詳しくはこちら</a>`,
  },
  NetInterfaceEmptyHelp: {
    en: "No available network card found",
    "zh-cn": "没有找到可用的网卡",
    ja: "利用可能なネットワークカードが見つかりません",
  },
  "Http Interface": {
    en: "HTTP Interface",
    "zh-cn": "HTTP 请求网卡",
    ja: "HTTP リクエスト用インターフェース",
  },
  Default: { en: "Default", "zh-cn": "默认", ja: "デフォルト" },
  HttpInterfaceHelp: {
    en: "Bind HTTP requests to a specific network interface (similar to curl --interface). Leave empty to use the default.",
    "zh-cn": "发送 HTTP 请求时绑定指定网卡（类似 curl --interface）。留空则使用默认网卡。",
    ja: "HTTP リクエストを指定したネットワークインターフェースにバインドします（curl --interface と同様）。空欄の場合はデフォルトのインターフェースを使用します。",
  },
  Login: { en: "Login", "zh-cn": "登录", ja: "ログイン" },
  LoginSubtitle: {
    en: "Sign in to manage your dynamic DNS configurations",
    "zh-cn": "登录以管理您的动态域名解析配置",
    ja: "ダイナミック DNS 設定を管理するにはログインしてください",
  },
  LoginInit: {
    en: "Login and configure as an administrator account",
    "zh-cn": "登录并配置为管理员账号",
    ja: "管理者アカウントとしてログインし、設定する",
  },
  LoginInitHint: {
    en: "Initial Setup: Enter the administrator username and password you want to create.",
    "zh-cn": "首次初始化：请输入您要创建的管理员用户名和密码（启动后 30 分钟内有效）。",
    ja: "初期設定: 作成する管理者ユーザー名とパスワードを入力してください。",
  },
  Logout: { en: "Logout", "zh-cn": "注销", ja: "ログアウト" },
  webhookTestTooltip: {
    en: "Send fake data to the Webhook URL immediately to test if the Webhook works properly",
    "zh-cn": "立即发送一条假数据到 Webhook URL，用于测试 Webhook 是否正常工作",
    ja: "ダミーデータを Webhook URL に即座に送信し、Webhook が正常に動作するかテストします",
  },
  WebhookTestSuccess: {
    en: "Simulation test submitted! Sent fake data to test whether the Webhook is working.",
    "zh-cn": "提交模拟测试成功! 数据为假数据, 只是为了测试 Webhook 正常与否",
    ja: "テスト送信が完了しました（動作確認用のダミーデータです）",
  },
  themeTooltip: {
    en: "Click: Switch theme · Long press: Restore auto mode",
    "zh-cn": "单击：切换明暗主题 · 长按：恢复自动跟随系统",
    ja: "クリック: テーマ切替 · 長押し: 自動モードに戻す",
  },
  ThemeRestoredAuto: {
    en: "Theme has been restored to auto mode",
    "zh-cn": "主题已恢复自动跟随系统",
    ja: "テーマは自動モードに戻りました",
  },
  LogsDesc: {
    en: "Real-time system & DNS resolution logs (refreshes every 5s)",
    "zh-cn": "系统与域名解析运行日志（每 5 秒自动刷新）",
    ja: "システムと DNS 解決ログ（5秒ごとに自動更新）",
  },
  NoLogs: {
    en: "No logs yet",
    "zh-cn": "暂无运行日志",
    ja: "ログはまだありません",
  },
  IndexOutOfRange: {
    en: "Index out of range",
    "zh-cn": "索引超出范围",
    ja: "インデックスが範囲外です",
  },
  InvalidRegex: {
    en: "Invalid regular expression",
    "zh-cn": "无效的正则表达式",
    ja: "無効な正規表現です",
  },
  NoMatchFound: {
    en: "No match found",
    "zh-cn": "无匹配项",
    ja: "一致する項目がありません",
  },
  MatchedPrefix: {
    en: "Matched: ",
    "zh-cn": "匹配到: ",
    ja: "一致: ",
  },
  UpgradeTitle: {
    en: "Version & Auto Upgrade",
    "zh-cn": "版本检查与在线升级",
    ja: "バージョン確認と自動更新",
  },
  UpgradeSubtitle: {
    en: "Check GitHub Releases and upgrade ddns-go binary in one click",
    "zh-cn": "从 GitHub Releases 检测最新版本并一键在线升级重启",
    ja: "GitHub Releases から最新バージョンを確認しワンクリックで更新します",
  },
  UpgradeTooltip: {
    en: "Check for updates / Auto upgrade",
    "zh-cn": "检查更新 / 在线自动升级",
    ja: "アップデート確認 / 自動更新",
  },
  CurrentVersion: {
    en: "Current Version",
    "zh-cn": "当前版本",
    ja: "現在のバージョン",
  },
  LatestVersion: {
    en: "Latest Version",
    "zh-cn": "最新版本",
    ja: "最新バージョン",
  },
  CheckingUpdate: {
    en: "Checking latest version from GitHub...",
    "zh-cn": "正在从 GitHub 检查最新版本...",
    ja: "GitHub から最新バージョンを確認中...",
  },
  CheckAgain: {
    en: "Check Again",
    "zh-cn": "重新检查",
    ja: "再確認",
  },
  UpgradeNow: {
    en: "Upgrade & Restart Now",
    "zh-cn": "立即升级并重启",
    ja: "今すぐ更新して再起動",
  },
  UpgradingBinary: {
    en: "Downloading and replacing binary...",
    "zh-cn": "正在下载新版本并替换程序...",
    ja: "最新バイナリをダウンロードして置換中...",
  },
  RestartingWait: {
    en: "Upgrade succeeded! Restarting service and reconnecting...",
    "zh-cn": "升级成功！正在平滑重启服务并等待自动重连...",
    ja: "更新完了！サービスを再起動して再接続しています...",
  },
  AlreadyLatest: {
    en: "You are running the latest version.",
    "zh-cn": "当前已是最新版本，无需升级。",
    ja: "すでに最新バージョンを使用しています。",
  },
  NewVersionReady: {
    en: "A new version is available! Click Upgrade Now to download, replace, and restart automatically.",
    "zh-cn": "发现新版本！点击“立即升级并重启”将自动下载替换程序并平滑重启。",
    ja: "新しいバージョンが利用可能です！「今すぐ更新して再起動」をクリックすると自動的に更新されます。",
  },
  DockerUpgradeHint: {
    en: "Running inside a Docker container. Please pull the latest image (e.g. docker pull jeessy/ddns-go:latest) to upgrade.",
    "zh-cn": "检测到当前运行在 Docker 容器内，请通过重新拉取最新镜像进行升级（如 docker pull jeessy/ddns-go:latest）。",
    ja: "Docker コンテナ内で実行中です。最新のイメージをプル（docker pull jeessy/ddns-go:latest）して更新してください。",
  },
  DevUpgradeHint: {
    en: "Running a local development build (DEV). Online binary replacement is disabled.",
    "zh-cn": "当前为本地开发构建版本（DEV），不支持在线覆盖升级二进制文件。",
    ja: "開発ビルド（DEV）のため、オンライン自動更新は無効です。",
  },
  ReleaseNotes: {
    en: "Release Notes",
    "zh-cn": "更新说明",
    ja: "リリースノート",
  },
  ViewOnGitHub: {
    en: "View on GitHub Releases",
    "zh-cn": "在 GitHub Releases 查看详情",
    ja: "GitHub Releases で詳細を見る",
  },
};

export function normalizeToUILang(raw?: string | null): UILang {
  const val = String(raw || "")
    .replaceAll("_", "-")
    .toLowerCase()
    .trim();
  if (val.startsWith("zh")) return "zh";
  if (val.startsWith("ja")) return "ja";
  if (val.startsWith("en")) return "en";
  return "zh";
}

function detectInitialLang(serverLang?: string): UILang {
  if (serverLang && serverLang.trim() !== "") {
    return normalizeToUILang(serverLang);
  }
  const stored = typeof localStorage !== "undefined" ? localStorage.getItem("lang") : null;
  if (stored) {
    return normalizeToUILang(stored);
  }
  const nav = typeof navigator !== "undefined" ? navigator.language : "en";
  const v = String(nav || "en").toLowerCase();
  if (v.startsWith("zh")) return "zh";
  if (v.startsWith("ja")) return "ja";
  return "en";
}

export function resolveDict(dict: LangDict, lang: UILang): string {
  if (lang === "zh") {
    return dict["zh-cn"] ?? dict.en;
  }
  if (lang === "ja") {
    return dict.ja ?? dict.en;
  }
  return dict.en;
}

interface I18nContextValue {
  lang: UILang;
  setLangState: (next: UILang) => void;
  t: (keyOrDict: string | LangDict) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialServerLang,
  children,
}: {
  initialServerLang?: string;
  children: React.ReactNode;
}) {
  const [lang, setLangInternal] = useState<UILang>(() =>
    detectInitialLang(initialServerLang)
  );

  const setLangState = useCallback((next: UILang) => {
    setLangInternal(next);
    try {
      localStorage.setItem("lang", next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const t = useCallback(
    (keyOrDict: string | LangDict): string => {
      if (typeof keyOrDict === "string") {
        const entry = I18N_MAP[keyOrDict];
        if (!entry) return keyOrDict;
        return resolveDict(entry, lang);
      }
      return resolveDict(keyOrDict, lang);
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLangState, t }),
    [lang, setLangState, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
