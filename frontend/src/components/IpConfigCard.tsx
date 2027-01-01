import { useEffect, useMemo } from "react";
import { AlertCircle, CheckCircle2, Network } from "lucide-react";
import { ExpandableDomainsTextarea } from "@/components/ExpandableDomainsTextarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n";
import type { NetInterface } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY_IFACE = "__none__";

export function IpConfigCard({
  family,
  enabled,
  getType,
  url,
  netInterface,
  cmd,
  ipv6Reg,
  domains,
  interfaces,
  onChange,
}: {
  family: "IPv4" | "IPv6";
  enabled: boolean;
  getType: string;
  url: string;
  netInterface: string;
  cmd: string;
  ipv6Reg?: string;
  domains: string;
  interfaces: NetInterface[];
  onChange: (
    patch: {
      enable?: boolean;
      getType?: string;
      url?: string;
      netInterface?: string;
      cmd?: string;
      ipv6Reg?: string;
      domains?: string;
    },
    options?: { silent?: boolean }
  ) => void;
}) {
  const { t } = useI18n();
  const isV6 = family === "IPv6";
  const prefix = isV6 ? "Ipv6" : "Ipv4";

  // Ensure netInterface falls back to first available interface if missing without marking form dirty on load
  useEffect(() => {
    if (interfaces.length === 0) return;
    const exists = interfaces.some((item) => item.Name === netInterface);
    if (!exists) {
      onChange({ netInterface: interfaces[0].Name }, { silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interfaces, netInterface]);

  const normalizedGetType =
    getType === "netInterface" || getType === "cmd" ? getType : "url";

  const selectedIface = useMemo(
    () =>
      interfaces.find((item) => item.Name === netInterface) ?? interfaces[0],
    [interfaces, netInterface]
  );

  // Live IPv6 regular expression / @N index matcher
  const ipv6MatchResult = useMemo(() => {
    if (!isV6 || !ipv6Reg || ipv6Reg.trim() === "") return null;
    const curAddrs = selectedIface?.Address ?? [];
    const indexMatch = ipv6Reg.match(/^@(\d+)$/);
    if (indexMatch) {
      const idx = parseInt(indexMatch[1], 10) - 1;
      if (idx < 0 || idx >= curAddrs.length) {
        return { ok: false, message: t("IndexOutOfRange") };
      }
      return { ok: true, message: `${t("MatchedPrefix")}${curAddrs[idx]}` };
    }
    let reg: RegExp;
    try {
      reg = new RegExp(ipv6Reg);
    } catch {
      return { ok: false, message: t("InvalidRegex") };
    }
    for (const addr of curAddrs) {
      if (reg.test(addr)) {
        return { ok: true, message: `${t("MatchedPrefix")}${addr}` };
      }
    }
    return { ok: false, message: t("NoMatchFound") };
  }, [isV6, ipv6Reg, selectedIface, t]);

  return (
    <Card className={cn(!enabled && "border-dashed opacity-85")}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
                enabled
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Network className="h-4 w-4" />
            </span>
            <span>{family}</span>
            <Badge variant={enabled ? "success" : "secondary"}>
              {enabled ? t("EnabledState") : t("DisabledState")}
            </Badge>
          </CardTitle>

          <div className="flex items-center gap-2">
            <Label
              htmlFor={`${prefix}Enable`}
              className="cursor-pointer text-xs sm:text-sm text-muted-foreground"
            >
              {t("Enabled")}
            </Label>
            <Switch
              id={`${prefix}Enable`}
              checked={enabled}
              onCheckedChange={(checked) => onChange({ enable: checked })}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent
        className={cn(
          "space-y-4 transition-opacity",
          !enabled && "opacity-65"
        )}
      >
        <div className="space-y-2">
          <Label>{t("Get IP method")}</Label>
          <Tabs
            value={normalizedGetType}
            onValueChange={(val) => onChange({ getType: val })}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="url" id={`urlRadio${prefix}`}>
                {t("By api")}
              </TabsTrigger>
              <TabsTrigger
                value="netInterface"
                id={`netInterfaceRadio${prefix}`}
              >
                {t("By network card")}
              </TabsTrigger>
              <TabsTrigger value="cmd" id={`cmdRadio${prefix}`}>
                {t("By command")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="url" className="space-y-1.5">
              <Input
                type="url"
                id={`${prefix}Url`}
                name={`${prefix}Url`}
                value={url}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder={
                  isV6
                    ? "https://speed.neu6.edu.cn/getIP.php"
                    : "https://api.ipify.org"
                }
              />
              <p className="text-xs text-muted-foreground break-all leading-relaxed">
                {t(isV6 ? "Ipv6UrlHelp" : "Ipv4UrlHelp")}
              </p>
            </TabsContent>

            <TabsContent value="netInterface" className="space-y-3">
              <div className="space-y-1.5">
                <Select
                  disabled={interfaces.length === 0}
                  value={
                    selectedIface ? selectedIface.Name : EMPTY_IFACE
                  }
                  onValueChange={(val) => {
                    if (val !== EMPTY_IFACE) {
                      onChange({ netInterface: val });
                    }
                  }}
                >
                  <SelectTrigger id={`${prefix}NetInterface`}>
                    <SelectValue placeholder={t("NetInterfaceEmptyHelp")} />
                  </SelectTrigger>
                  <SelectContent>
                    {interfaces.length === 0 ? (
                      <SelectItem value={EMPTY_IFACE}>
                        {t("NetInterfaceEmptyHelp")}
                      </SelectItem>
                    ) : (
                      interfaces.map((iface) => (
                        <SelectItem key={iface.Name} value={iface.Name}>
                          {iface.Name}
                          {iface.Address && iface.Address.length > 0
                            ? ` [${iface.Address.join(", ")}]`
                            : ""}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>

                {interfaces.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("NetInterfaceEmptyHelp")}</span>
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {t(isV6 ? "Ipv6NetInterfaceHelp" : "Ipv4NetInterfaceHelp")}
                  </p>
                )}
              </div>

              {isV6 && (
                <div className="space-y-1.5 pt-1" id="Ipv6RegDiv">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="Ipv6Reg">{t("Regular exp.")}</Label>
                    {ipv6MatchResult && (
                      <Badge
                        variant={ipv6MatchResult.ok ? "success" : "destructive"}
                        className="font-mono text-[11px]"
                      >
                        {ipv6MatchResult.ok ? (
                          <CheckCircle2 className="mr-1 h-3 w-3 shrink-0" />
                        ) : (
                          <AlertCircle className="mr-1 h-3 w-3 shrink-0" />
                        )}
                        <span className="truncate max-w-[240px] sm:max-w-xs">
                          {ipv6MatchResult.message}
                        </span>
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="Ipv6Reg"
                    name="Ipv6Reg"
                    value={ipv6Reg || ""}
                    onChange={(e) => onChange({ ipv6Reg: e.target.value })}
                    placeholder="@1"
                    className="font-mono"
                    spellCheck={false}
                  />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {t("regHelp")}
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="cmd" className="space-y-1.5">
              <Input
                type="text"
                id={`${prefix}Cmd`}
                name={`${prefix}Cmd`}
                value={cmd}
                onChange={(e) => onChange({ cmd: e.target.value })}
                placeholder={
                  isV6 ? "ip -6 addr show eth0" : "ip -4 addr show eth0"
                }
                className="font-mono"
                spellCheck={false}
              />
              <p
                className="help-rich text-xs text-muted-foreground leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: t(isV6 ? "Ipv6CmdHelp" : "Ipv4CmdHelp"),
                }}
              />
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}Domains`}>{t("Domains")}</Label>
          <ExpandableDomainsTextarea
            id={`${prefix}Domains`}
            name={`${prefix}Domains`}
            value={domains}
            onChange={(next) => onChange({ domains: next })}
            placeholder={"example.com\nwww.example.com"}
          />
          <p
            className="help-rich text-xs text-muted-foreground leading-relaxed"
            dangerouslySetInnerHTML={{ __html: t("domainsHelp") }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
