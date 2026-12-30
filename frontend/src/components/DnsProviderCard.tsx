import { useMemo, useState } from "react";
import { Cloud, Eye, EyeOff, Info, Search, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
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
import { useI18n } from "@/lib/i18n";
import { DNS_PROVIDERS, DNS_PROVIDER_LIST } from "@/lib/providers";
import type { DnsConfItem, NetInterface } from "@/lib/types";
import { cn } from "@/lib/utils";
import { docs } from "@/lib/website";

const EMPTY_VALUE = "__empty__";

const TTL_OPTIONS = [
  { value: "", labelKey: "Auto" },
  { value: "1", labelKey: "1s" },
  { value: "5", labelKey: "5s" },
  { value: "10", labelKey: "10s" },
  { value: "60", labelKey: "1m" },
  { value: "120", labelKey: "2m" },
  { value: "600", labelKey: "10m" },
  { value: "1800", labelKey: "30m" },
  { value: "3600", labelKey: "1h" },
];

export function DnsProviderCard({
  conf,
  allInterfaces,
  onChange,
}: {
  conf: DnsConfItem;
  allInterfaces: NetInterface[];
  onChange: (patch: Partial<DnsConfItem>) => void;
}) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState("");
  const [maskSecret, setMaskSecret] = useState(false);

  const activeProvider =
    DNS_PROVIDERS[conf.DnsName] ?? DNS_PROVIDERS.alidns;

  const guide = activeProvider.key === "callback"
    ? "callback"
    : `providers#${activeProvider.docsAnchor ?? activeProvider.key}`;

  const filteredProviders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DNS_PROVIDER_LIST;
    return DNS_PROVIDER_LIST.filter((p) => {
      const en = p.name.en.toLowerCase();
      const zh = (p.name["zh-cn"] || "").toLowerCase();
      const ja = (p.name.ja || "").toLowerCase();
      return (
        p.key.toLowerCase().includes(q) ||
        en.includes(q) ||
        zh.includes(q) ||
        ja.includes(q)
      );
    });
  }, [query]);

  const validInterfaceValues = useMemo(
    () => new Set(allInterfaces.map((i) => i.Name)),
    [allInterfaces]
  );

  const httpInterfaceValue =
    conf.HttpInterface && validInterfaceValues.has(conf.HttpInterface)
      ? conf.HttpInterface
      : EMPTY_VALUE;

  const ttlValue = TTL_OPTIONS.some((o) => o.value === conf.TTL)
    ? conf.TTL || EMPTY_VALUE
    : EMPTY_VALUE;

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Cloud className="h-4 w-4" />
            </span>
            <span>{t("DNS Provider")}</span>
          </CardTitle>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("SearchProvider")}
              className="h-9 sm:h-8 pl-8 pr-7 text-sm sm:text-xs"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {filteredProviders.length === 0 ? (
          <div className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
            {t("NoProviderFound")}
          </div>
        ) : (
          <div
            id="DnsSelector"
            role="radiogroup"
            aria-label={t("DNS Provider")}
            className="grid grid-cols-2 min-[375px]:grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7"
          >
            {filteredProviders.map((provider) => {
              const selected = conf.DnsName === provider.key;
              return (
                <button
                  key={provider.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  title={t(provider.name)}
                  onClick={() => onChange({ DnsName: provider.key })}
                  className={cn(
                    "group relative flex min-h-8 items-center justify-center rounded-md border px-2 text-center text-xs font-medium transition-all",
                    selected
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border/80 bg-background/60 text-foreground/85 hover:border-primary/40 hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <span className="min-w-0 text-balance">{t(provider.name)}</span>
                </button>
              );
            })}
          </div>
        )}

        <Alert variant="info" className="help-rich">
          <Info className="h-4 w-4" />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 leading-relaxed">
            <div
              id="dnsHelp"
              className="min-w-0 wrap-anywhere"
              dangerouslySetInnerHTML={{ __html: t(activeProvider.helpHtml) }}
            />
            <a
              href={`${docs(lang)}/${guide}`}
              target="_blank"
              rel="noreferrer"
            >
              {t(activeProvider.name)} {t("SetupGuide")}
            </a>
          </div>
        </Alert>

        <div className="grid grid-cols-1 gap-4">
          {activeProvider.idLabel ? (
            <div className="space-y-1.5">
              <Label htmlFor="DnsID" id="dnsIdLabel">
                {activeProvider.idLabel}
              </Label>
              <Input
                id="DnsID"
                name="DnsID"
                value={conf.DnsID}
                onChange={(e) => onChange({ DnsID: e.target.value })}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="DnsSecret" id="dnsSecretLabel">
              {activeProvider.secretLabel}
            </Label>
            <div className="relative">
              <Input
                id="DnsSecret"
                name="DnsSecret"
                type={
                  maskSecret && conf.DnsName !== "callback"
                    ? "password"
                    : "text"
                }
                value={conf.DnsSecret}
                onChange={(e) => onChange({ DnsSecret: e.target.value })}
                autoComplete="off"
                spellCheck={false}
                className={conf.DnsName !== "callback" ? "pr-9" : undefined}
              />
              {conf.DnsName !== "callback" && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle visibility"
                  onClick={() => setMaskSecret((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {maskSecret ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
          </div>

          {activeProvider.extParamLabel ? (
            <div className="space-y-1.5" id="DnsExtParamRow">
              <Label htmlFor="DnsExtParam" id="dnsExtParamLabel">
                {activeProvider.extParamLabel}
              </Label>
              <Input
                id="DnsExtParam"
                name="DnsExtParam"
                value={conf.DnsExtParam}
                placeholder={activeProvider.extParamPlaceholder || ""}
                onChange={(e) => onChange({ DnsExtParam: e.target.value })}
                autoComplete="off"
              />
              {activeProvider.extParamHelpHtml && (
                <p
                  className="help-rich text-xs text-muted-foreground"
                  dangerouslySetInnerHTML={{
                    __html: t(activeProvider.extParamHelpHtml),
                  }}
                />
              )}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="TTL">TTL</Label>
              <Select
                value={ttlValue}
                onValueChange={(v) =>
                  onChange({ TTL: v === EMPTY_VALUE ? "" : v })
                }
              >
                <SelectTrigger id="TTL">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TTL_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value || EMPTY_VALUE}
                      value={opt.value || EMPTY_VALUE}
                    >
                      {t(opt.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("ttlHelp")}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="HttpInterface">{t("Http Interface")}</Label>
              <Select
                value={httpInterfaceValue}
                onValueChange={(v) =>
                  onChange({ HttpInterface: v === EMPTY_VALUE ? "" : v })
                }
              >
                <SelectTrigger id="HttpInterface">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY_VALUE}>{t("Default")}</SelectItem>
                  {allInterfaces.map((iface) => (
                    <SelectItem key={iface.Name} value={iface.Name}>
                      {iface.Name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("HttpInterfaceHelp")}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
