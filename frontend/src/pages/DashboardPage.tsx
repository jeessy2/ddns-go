import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpCircle,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Save,
  Send,
  Settings2,
  Terminal,
  Trash2,
  Webhook as WebhookIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DnsProviderCard } from "@/components/DnsProviderCard";
import { IpConfigCard } from "@/components/IpConfigCard";
import { LangSelector } from "@/components/LangSelector";
import { LogsSheet } from "@/components/LogsSheet";
import { SiteLinks } from "@/components/SiteLinks";
import { ThemeButton } from "@/components/ThemeButton";
import { UpgradeDialog, fetchUpdateCheck } from "@/components/UpgradeDialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiGet, apiPost } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { DNS_PROVIDERS } from "@/lib/providers";
import type {
  DnsConfItem,
  GlobalConf,
  UpdateCheckInfo,
  WritingBootData,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const UPDATE_CACHE_KEY = "ddns_go_update_info";
const UPDATE_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function readCachedUpdateInfo(currentVersion: string): UpdateCheckInfo | null {
  try {
    const raw = localStorage.getItem(UPDATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      data?: UpdateCheckInfo;
      checkedAt?: number;
    };
    if (
      !parsed?.data ||
      typeof parsed.checkedAt !== "number" ||
      Date.now() - parsed.checkedAt > UPDATE_CACHE_TTL_MS ||
      parsed.data.currentVersion !== currentVersion
    ) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCachedUpdateInfo(info: UpdateCheckInfo) {
  try {
    localStorage.setItem(
      UPDATE_CACHE_KEY,
      JSON.stringify({ data: info, checkedAt: Date.now() })
    );
  } catch {
    // ignore storage errors
  }
}

export function DashboardPage({ boot }: { boot: WritingBootData }) {
  const { lang, t } = useI18n();

  const createDefaultDnsConf = useCallback((): DnsConfItem => {
    const isZh = lang === "zh";
    return {
      OrigIndex: -1,
      Name: "",
      DnsName: "alidns",
      DnsID: "",
      DnsSecret: "",
      DnsExtParam: "",
      TTL: "",
      HttpInterface: "",
      Ipv4Enable: true,
      Ipv4GetType: "url",
      Ipv4Url: isZh
        ? "https://ddns.oray.com/checkip, https://ip.3322.net, https://4.ipw.cn, https://v4.yinghualuo.cn/bejson, https://myip.ipip.net"
        : "https://api.ipify.org, https://ddns.oray.com/checkip, https://ip.3322.net, https://4.ipw.cn, https://v4.yinghualuo.cn/bejson",
      Ipv4NetInterface: boot.ipv4[0]?.Name ?? "",
      Ipv4Cmd: "",
      Ipv4Domains: "",
      Ipv6Enable: true,
      Ipv6GetType: "netInterface",
      Ipv6Url: isZh
        ? "https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson"
        : "https://api64.ipify.org, https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson",
      Ipv6NetInterface: boot.ipv6[0]?.Name ?? "",
      Ipv6Cmd: "",
      Ipv6Reg: "",
      Ipv6Domains: "",
    };
  }, [boot.ipv4, boot.ipv6, lang]);

  const [dnsList, setDnsList] = useState<DnsConfItem[]>(() => {
    if (boot.dnsConf && boot.dnsConf.length > 0) {
      return boot.dnsConf;
    }
    return [
      {
        OrigIndex: -1,
        Name: "",
        DnsName: "alidns",
        DnsID: "",
        DnsSecret: "",
        DnsExtParam: "",
        TTL: "",
        HttpInterface: "",
        Ipv4Enable: true,
        Ipv4GetType: "url",
        Ipv4Url:
          boot.lang === "en"
            ? "https://api.ipify.org, https://ddns.oray.com/checkip, https://ip.3322.net, https://4.ipw.cn, https://v4.yinghualuo.cn/bejson"
            : "https://ddns.oray.com/checkip, https://ip.3322.net, https://4.ipw.cn, https://v4.yinghualuo.cn/bejson, https://myip.ipip.net",
        Ipv4NetInterface: boot.ipv4[0]?.Name ?? "",
        Ipv4Cmd: "",
        Ipv4Domains: "",
        Ipv6Enable: true,
        Ipv6GetType: "netInterface",
        Ipv6Url:
          boot.lang === "en"
            ? "https://api64.ipify.org, https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson"
            : "https://speed.neu6.edu.cn/getIP.php, https://v6.ident.me, https://6.ipw.cn, https://v6.yinghualuo.cn/bejson",
        Ipv6NetInterface: boot.ipv6[0]?.Name ?? "",
        Ipv6Cmd: "",
        Ipv6Reg: "",
        Ipv6Domains: "",
      },
    ];
  });

  // Default to last item just like original (`configIndex = -1` -> `dnsConf.length - 1`)
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(0, (boot.dnsConf?.length || 1) - 1)
  );

  const [globalConf, setGlobalConf] = useState<GlobalConf>(() => ({
    NotAllowWanAccess: boot.notAllowWanAccess,
    Username: boot.username || "",
    Password: "",
    Lang: boot.lang || "",
    WebhookURL: boot.webhookURL || "",
    WebhookRequestBody: boot.webhookRequestBody || "",
    WebhookHeaders: boot.webhookHeaders || "",
  }));

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Rename Dialog state
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");

  // Online Upgrade Dialog & silent background new-version discovery
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const currentVersion = boot.version || "DEV";
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckInfo | null>(() =>
    readCachedUpdateInfo(currentVersion)
  );

  const handleUpdateInfoLoaded = useCallback((next: UpdateCheckInfo) => {
    setUpdateInfo(next);
    writeCachedUpdateInfo(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (readCachedUpdateInfo(currentVersion)) {
      return;
    }
    (async () => {
      try {
        const resp = await fetchUpdateCheck();
        if (!cancelled && resp.Code === 200 && resp.Data) {
          setUpdateInfo(resp.Data);
          writeCachedUpdateInfo(resp.Data);
        }
      } catch {
        // silent when offline or GitHub API unreachable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentVersion]);

  // Logs Drawer & 5s background polling state
  const [logsOpen, setLogsOpen] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [unreadLogs, setUnreadLogs] = useState(0);
  const logsOpenRef = useRef(logsOpen);
  logsOpenRef.current = logsOpen;

  const safeIndex = Math.min(activeIndex, Math.max(0, dnsList.length - 1));
  const currentConf = dnsList[safeIndex] ?? dnsList[0];
  const pillListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = pillListRef.current;
    if (!container || container.scrollHeight <= container.clientHeight) return;
    const activeEl = container.querySelector<HTMLElement>(
      '[data-active="true"]'
    );
    if (!activeEl) return;
    const elTop = activeEl.offsetTop;
    const elBottom = elTop + activeEl.offsetHeight;
    if (elTop < container.scrollTop) {
      container.scrollTop = elTop;
    } else if (elBottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = elBottom - container.clientHeight;
    }
  }, [safeIndex, dnsList.length]);

  const getConfDisplayName = useCallback(
    (item: DnsConfItem, idx: number) => {
      if (item.Name && item.Name.trim() !== "") {
        return item.Name;
      }
      const provider = DNS_PROVIDERS[item.DnsName];
      const providerLabel = provider ? t(provider.name) : item.DnsName;
      return `${idx + 1} - ${providerLabel}`;
    },
    [t]
  );

  const updateCurrentConf = useCallback(
    (patch: Partial<DnsConfItem>, options?: { silent?: boolean }) => {
      setDnsList((prev) =>
        prev.map((item, idx) =>
          idx === safeIndex ? { ...item, ...patch } : item
        )
      );
      if (!options?.silent) {
        setDirty(true);
      }
    },
    [safeIndex]
  );

  const updateGlobal = useCallback((patch: Partial<GlobalConf>) => {
    setGlobalConf((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  }, []);

  const handleAddConfig = () => {
    const nextItem = createDefaultDnsConf();
    setDnsList((prev) => {
      const next = [...prev, nextItem];
      setActiveIndex(next.length - 1);
      return next;
    });
    setDirty(true);
  };

  const handleOpenRename = () => {
    setRenameDraft(currentConf?.Name || "");
    setRenameOpen(true);
  };

  const handleConfirmRename = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentConf({ Name: renameDraft.trim() });
    setRenameOpen(false);
  };

  const handleDeleteConfig = () => {
    if (dnsList.length <= 1) {
      setDnsList([createDefaultDnsConf()]);
      setActiveIndex(0);
      setDirty(true);
      return;
    }
    setDnsList((prev) => {
      const next = prev.filter((_, idx) => idx !== safeIndex);
      setActiveIndex(Math.max(0, Math.min(safeIndex, next.length - 1)));
      return next;
    });
    setDirty(true);
  };

  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);

    // Strip DnsID for providers without idLabel (just like original behavior)
    const normalizedDnsConf = dnsList.map((item) => {
      const provider = DNS_PROVIDERS[item.DnsName];
      if (provider && !provider.idLabel) {
        return { ...item, DnsID: "" };
      }
      return item;
    });

    try {
      const resp = await apiPost<{ result: string; dnsConf?: string }>("save", {
        ...globalConf,
        DnsConf: normalizedDnsConf,
      });

      if (resp.result !== "ok") {
        toast.error(resp.result, { duration: 5000 });
        return;
      }

      toast.success(t("SavedSuccess"), { duration: 2000 });
      setDirty(false);
      // Clear password box after successful save so we don't re-submit raw password accidentally
      setGlobalConf((prev) => ({ ...prev, Password: "" }));

      if (resp.dnsConf) {
        try {
          const parsed = JSON.parse(resp.dnsConf) as DnsConfItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setDnsList(parsed);
            setActiveIndex((prev) => Math.min(prev, parsed.length - 1));
          } else {
            setDnsList([createDefaultDnsConf()]);
            setActiveIndex(0);
          }
        } catch {
          // ignore parse error
        }
      }
    } catch (err) {
      toast.error(String(err), { duration: 5000 });
    } finally {
      setSaving(false);
    }
  }, [createDefaultDnsConf, dnsList, globalConf, saving, t]);

  // Support Ctrl+S / Cmd+S shortcut to save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave]);

  const fetchLogs = useCallback(
    async (notifyNew: boolean) => {
      try {
        const resp = await apiGet<string[] | string>("logs");
        if (!Array.isArray(resp)) {
          return;
        }
        setLogs(resp);

        const oldLogItem = localStorage.getItem("logItem") || "";
        const latestItem = resp[resp.length - 1] || "";
        localStorage.setItem("logItem", latestItem);

        if (!notifyNew) return;

        const lastIdx = oldLogItem ? resp.lastIndexOf(oldLogItem) : -1;
        const newLogs = resp.slice(lastIdx + 1);
        if (newLogs.length === 0 || logsOpenRef.current) {
          return;
        }

        setUnreadLogs((prev) => prev + newLogs.length);

        if (newLogs.length <= 3) {
          for (const line of newLogs) {
            toast.info(line.trim());
            await delay(800);
          }
        } else {
          toast.info(
            t({
              en: `Please check the previous ${newLogs.length - 2} logs in Logs panel`,
              "zh-cn": `前 ${newLogs.length - 2} 条日志请打开日志面板查看`,
              ja: `前の ${newLogs.length - 2} 件のログはログパネルで確認してください`,
            })
          );
          for (const line of newLogs.slice(-2)) {
            toast.info(line.trim());
            await delay(800);
          }
        }
      } catch {
        // silent background poll error
      }
    },
    [t]
  );

  useEffect(() => {
    let cancelled = false;
    let timer: number | null = null;

    const loop = async (isFirst: boolean) => {
      await fetchLogs(!isFirst);
      if (!cancelled) {
        timer = window.setTimeout(() => loop(false), 5000);
      }
    };

    loop(true);
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
  }, [fetchLogs]);

  const handleOpenLogs = (open: boolean) => {
    setLogsOpen(open);
    if (open) {
      setUnreadLogs(0);
      fetchLogs(false);
    }
  };

  const handleClearLogs = async () => {
    try {
      await apiGet("clearLog");
      localStorage.setItem("logItem", "");
      setUnreadLogs(0);
      await fetchLogs(false);
    } catch (err) {
      toast.error(String(err), { duration: 5000 });
    }
  };

  const handleWebhookTest = async () => {
    if (testingWebhook) return;
    setTestingWebhook(true);
    try {
      const resp = await apiPost<{ result?: string; msg?: string }>(
        "webhookTest",
        {
          URL: globalConf.WebhookURL,
          RequestBody: globalConf.WebhookRequestBody,
          Headers: globalConf.WebhookHeaders,
        }
      );
      if (resp && typeof resp === "object" && resp.result && resp.result !== "ok") {
        toast.error(resp.msg || resp.result, { duration: 5000 });
      } else {
        toast.success(t("WebhookTestSuccess"));
      }
      fetchLogs(false);
    } catch (err) {
      toast.error(String(err), { duration: 5000 });
    } finally {
      setTestingWebhook(false);
    }
  };

  const unreadTooltip = useMemo(() => {
    if (unreadLogs <= 0) return t("Logs");
    return t({
      en: `${unreadLogs} new logs`,
      "zh-cn": `新增 ${unreadLogs} 条日志`,
      ja: `新着ログ ${unreadLogs} 件`,
    });
  }, [t, unreadLogs]);

  return (
    <div className="min-h-screen bg-background pb-24 sm:pb-12">
      {/* Ambient top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-primary/6 via-transparent to-transparent"
      />

      {/* Sticky Glassmorphic Header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto grid min-h-14 max-w-5xl grid-cols-[1fr_auto] items-center gap-2 px-3.5 py-2 sm:px-6 lg:flex">
          <SiteLinks />
          <div className="flex min-w-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  id="upgradeBtn"
                  onClick={() => setUpgradeOpen(true)}
                  className={cn(
                    "inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors",
                    updateInfo?.hasUpdate
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-400"
                      : "border-border/80 bg-secondary text-secondary-foreground hover:bg-accent"
                  )}
                >
                  <span className="truncate">{boot.version || "DEV"}</span>
                  {updateInfo?.hasUpdate && (
                    <ArrowUpCircle className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {updateInfo?.hasUpdate
                  ? `${t("UpgradeTooltip")} (${updateInfo.latestVersion})`
                  : t("UpgradeTooltip")}
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:order-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  id="logsBtn"
                  onClick={() => handleOpenLogs(true)}
                  className="relative h-8 sm:h-9 px-2.5 gap-1.5"
                >
                  <Terminal className="h-4 w-4 text-primary" />
                  <span className="hidden sm:inline">{t("Logs")}</span>
                  {unreadLogs > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-muted px-1 text-[10px] font-semibold text-muted-foreground">
                      {unreadLogs > 99 ? "99+" : unreadLogs}
                    </span>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{unreadTooltip}</TooltipContent>
            </Tooltip>

            <ThemeButton />

            <LangSelector
              syncBackend={true}
              onLangSynced={(serverLang) =>
                setGlobalConf((prev) => ({ ...prev, Lang: serverLang }))
              }
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 sm:h-9 px-2.5 gap-1.5"
                >
                  <a href="./logout" aria-label={t("Logout")}>
                    <LogOut className="h-4 w-4 text-muted-foreground" />
                    <span className="hidden md:inline">{t("Logout")}</span>
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t("Logout")}</TooltipContent>
            </Tooltip>

            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="submit_btn hidden sm:inline-flex h-9 px-4 font-semibold"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? t("Saving") : t("Save")}</span>
              {dirty && !saving && (
                <span
                  className="ml-0.5 h-2 w-2 rounded-full bg-amber-300 animate-pulse-subtle"
                  title={t("UnsavedChanges")}
                />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-5 px-3.5 pt-5 sm:px-6 sm:pt-6">
        {/* Multi-Profile Management Toolbar */}
        <Card className="border-border/80 bg-card/90">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              {/* Mobile Select Dropdown */}
              <div className="flex items-center gap-2 sm:hidden">
                <Label
                  htmlFor="index-mobile"
                  className="shrink-0 text-xs font-medium text-muted-foreground"
                >
                  {t("Config:")}
                </Label>
                <Select
                  value={String(safeIndex)}
                  onValueChange={(val) => setActiveIndex(Number(val))}
                >
                  <SelectTrigger id="index-mobile" className="h-9 min-w-0 flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dnsList.map((item, idx) => (
                      <SelectItem key={idx} value={String(idx)}>
                        {getConfDisplayName(item, idx)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Desktop / Tablet Wrapping Pill Tabs */}
              <div
                ref={pillListRef}
                className="relative hidden sm:flex sm:flex-1 sm:flex-wrap items-center gap-1.5 min-w-0 max-h-44 overflow-y-auto"
              >
                {dnsList.map((item, idx) => {
                  const active = idx === safeIndex;
                  const displayName = getConfDisplayName(item, idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      data-active={active ? "true" : undefined}
                      title={displayName}
                      onClick={() => setActiveIndex(idx)}
                      className={cn(
                        "inline-flex min-h-8 max-w-full items-center gap-2 rounded-lg border px-3 py-1 text-xs font-medium transition-all",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border/80 bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <span className="max-w-48 truncate">{displayName}</span>
                      <span className="flex shrink-0 items-center gap-0.5">
                        {item.Ipv4Enable && (
                          <span
                            className={cn(
                              "rounded px-1 py-0 text-[10px] leading-4",
                              active
                                ? "bg-primary-foreground/20 text-primary-foreground"
                                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            )}
                          >
                            v4
                          </span>
                        )}
                        {item.Ipv6Enable && (
                          <span
                            className={cn(
                              "rounded px-1 py-0 text-[10px] leading-4",
                              active
                                ? "bg-primary-foreground/20 text-primary-foreground"
                                : "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                            )}
                          >
                            v6
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Profile Actions */}
              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  id="addBtn"
                  onClick={handleAddConfig}
                  className="h-8 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t("Add")}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  id="renameBtn"
                  onClick={handleOpenRename}
                  className="h-8 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{t("Rename")}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  id="delBtn"
                  onClick={handleDeleteConfig}
                  className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t("Delete")}</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Active DNS Profile Cards */}
        {currentConf && (
          <div id="formDnsConf" className="space-y-5">
            <DnsProviderCard
              conf={currentConf}
              allInterfaces={boot.allInterfaces || []}
              onChange={updateCurrentConf}
            />

            <IpConfigCard
              family="IPv4"
              enabled={currentConf.Ipv4Enable}
              getType={currentConf.Ipv4GetType}
              url={currentConf.Ipv4Url}
              netInterface={currentConf.Ipv4NetInterface}
              cmd={currentConf.Ipv4Cmd}
              domains={currentConf.Ipv4Domains}
              interfaces={boot.ipv4 || []}
              onChange={(patch, options) => {
                const next: Partial<DnsConfItem> = {};
                if (patch.enable !== undefined) next.Ipv4Enable = patch.enable;
                if (patch.getType !== undefined) next.Ipv4GetType = patch.getType;
                if (patch.url !== undefined) next.Ipv4Url = patch.url;
                if (patch.netInterface !== undefined)
                  next.Ipv4NetInterface = patch.netInterface;
                if (patch.cmd !== undefined) next.Ipv4Cmd = patch.cmd;
                if (patch.domains !== undefined) next.Ipv4Domains = patch.domains;
                updateCurrentConf(next, options);
              }}
            />

            <IpConfigCard
              family="IPv6"
              enabled={currentConf.Ipv6Enable}
              getType={currentConf.Ipv6GetType}
              url={currentConf.Ipv6Url}
              netInterface={currentConf.Ipv6NetInterface}
              cmd={currentConf.Ipv6Cmd}
              ipv6Reg={currentConf.Ipv6Reg}
              domains={currentConf.Ipv6Domains}
              interfaces={boot.ipv6 || []}
              onChange={(patch, options) => {
                const next: Partial<DnsConfItem> = {};
                if (patch.enable !== undefined) next.Ipv6Enable = patch.enable;
                if (patch.getType !== undefined) next.Ipv6GetType = patch.getType;
                if (patch.url !== undefined) next.Ipv6Url = patch.url;
                if (patch.netInterface !== undefined)
                  next.Ipv6NetInterface = patch.netInterface;
                if (patch.cmd !== undefined) next.Ipv6Cmd = patch.cmd;
                if (patch.ipv6Reg !== undefined) next.Ipv6Reg = patch.ipv6Reg;
                if (patch.domains !== undefined) next.Ipv6Domains = patch.domains;
                updateCurrentConf(next, options);
              }}
            />
          </div>
        )}

        {/* Global Settings & Webhook */}
        <div id="formGlobal" className="space-y-5">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Settings2 className="h-4 w-4" />
                </span>
                <span>{t("Others")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 bg-muted/30 p-3.5">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="NotAllowWanAccess"
                    className="cursor-pointer font-medium"
                  >
                    {t("Deny from WAN")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("NotAllowWanAccessHelp")}
                  </p>
                </div>
                <Switch
                  id="NotAllowWanAccess"
                  checked={globalConf.NotAllowWanAccess}
                  onCheckedChange={(checked) =>
                    updateGlobal({ NotAllowWanAccess: checked })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="Username">{t("Username")}</Label>
                  <Input
                    id="Username"
                    name="Username"
                    value={globalConf.Username}
                    autoComplete="username"
                    onChange={(e) =>
                      updateGlobal({ Username: e.target.value })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("accountHelp")}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="Password">{t("Password")}</Label>
                  <div className="relative">
                    <Input
                      id="Password"
                      name="Password"
                      type={showPassword ? "text" : "password"}
                      value={globalConf.Password}
                      autoComplete="new-password"
                      onChange={(e) =>
                        updateGlobal({ Password: e.target.value })
                      }
                      className="pr-9"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Toggle password visibility"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("passwordHelp")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <WebhookIcon className="h-4 w-4" />
                  </span>
                  <span>Webhook</span>
                </CardTitle>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      id="webhookTestBtn"
                      disabled={testingWebhook}
                      onClick={handleWebhookTest}
                    >
                      {testingWebhook ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span>{t("Try it")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">
                    {t("webhookTestTooltip")}
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="WebhookURL">URL</Label>
                <Input
                  id="WebhookURL"
                  name="WebhookURL"
                  value={globalConf.WebhookURL}
                  placeholder="https://example.com/webhook"
                  onChange={(e) =>
                    updateGlobal({ WebhookURL: e.target.value })
                  }
                />
                <p
                  className="help-rich text-xs text-muted-foreground leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: t("WebhookURLHelp") }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="WebhookRequestBody">RequestBody</Label>
                <Textarea
                  id="WebhookRequestBody"
                  name="WebhookRequestBody"
                  rows={3}
                  value={globalConf.WebhookRequestBody}
                  onChange={(e) =>
                    updateGlobal({ WebhookRequestBody: e.target.value })
                  }
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("WebhookRequestBodyHelp")}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="WebhookHeaders">Headers</Label>
                <Textarea
                  id="WebhookHeaders"
                  name="WebhookHeaders"
                  rows={2}
                  value={globalConf.WebhookHeaders}
                  placeholder="Authorization: Bearer API_KEY"
                  onChange={(e) =>
                    updateGlobal({ WebhookHeaders: e.target.value })
                  }
                  className="font-mono text-sm min-h-[56px]"
                />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("WebhookHeadersHelp")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Desktop Bottom Save Action */}
        <div className="hidden sm:flex items-center justify-end gap-3 pt-1">
          {dirty && (
            <span className="text-xs text-muted-foreground">
              {t("UnsavedChanges")}
            </span>
          )}
          <Button
            type="button"
            size="lg"
            disabled={saving}
            onClick={handleSave}
            className="submit_btn min-w-36 font-semibold shadow-md"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? t("Saving") : t("Save")}</span>
          </Button>
        </div>
      </main>

      {/* Mobile Sticky Bottom Save Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-background/90 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <Button
          type="button"
          size="lg"
          disabled={saving}
          onClick={handleSave}
          className="submit_btn w-full font-semibold shadow-md"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? t("Saving") : t("Save")}</span>
          {dirty && !saving && (
            <span className="ml-1 h-2 w-2 rounded-full bg-amber-300" />
          )}
        </Button>
      </div>

      {/* Rename Config Dialog */}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <form onSubmit={handleConfirmRename} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{t("Rename")}</DialogTitle>
              <DialogDescription>{t("RenameDesc")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="renameInput">{t("RenameHelp")}</Label>
              <Input
                id="renameInput"
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                autoFocus
                placeholder={
                  currentConf
                    ? `${safeIndex + 1} - ${currentConf.DnsName}`
                    : ""
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenameOpen(false)}
              >
                {t("Cancel")}
              </Button>
              <Button type="submit">{t("OK")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Online Version Check & Auto-Upgrade Dialog */}
      <UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        currentVersion={currentVersion}
        cachedInfo={updateInfo}
        onInfoLoaded={handleUpdateInfoLoaded}
      />

      {/* Responsive Logs Drawer */}
      <LogsSheet
        open={logsOpen}
        onOpenChange={handleOpenLogs}
        logs={logs}
        onClear={handleClearLogs}
      />
    </div>
  );
}
