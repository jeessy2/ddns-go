import { useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiPost } from "@/lib/api";
import { normalizeToUILang, type UILang, useI18n } from "@/lib/i18n";

const LANG_OPTIONS: { value: UILang; label: string; short: string }[] = [
  { value: "zh", label: "简体中文", short: "中文" },
  { value: "en", label: "English", short: "EN" },
  { value: "ja", label: "日本語", short: "日本語" },
];

export function LangSelector({
  syncBackend = true,
  onLangSynced,
}: {
  syncBackend?: boolean;
  onLangSynced?: (serverLang: string) => void;
}) {
  const { lang, setLangState, t } = useI18n();
  const [loading, setLoading] = useState(false);

  const currentOption =
    LANG_OPTIONS.find((item) => item.value === lang) ?? LANG_OPTIONS[0];

  const handleSelect = async (next: UILang) => {
    if (next === lang || loading) return;

    if (!syncBackend) {
      setLangState(next);
      return;
    }

    setLoading(true);
    try {
      const resp = await apiPost<{ result?: string; lang?: string; Msg?: string }>(
        "setLang",
        { Lang: next }
      );
      if (resp.result !== "ok") {
        toast.error(resp.Msg || resp.result || "Failed to switch language");
        return;
      }
      const resolved = normalizeToUILang(resp.lang || next);
      setLangState(resolved);
      if (resp.lang) {
        try {
          localStorage.setItem("lang", resp.lang);
        } catch {
          // ignore
        }
        onLangSynced?.(resp.lang);
      }
    } catch (err) {
      toast.error(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              id="langSelect"
              disabled={loading}
              aria-label={t("languageSelectTooltip")}
              className="h-8 sm:h-9 px-2.5 gap-1.5 shrink-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="hidden md:inline text-xs font-medium">
                {currentOption.short}
              </span>
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">{t("languageSelectTooltip")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        {LANG_OPTIONS.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            selected={opt.value === lang}
            onClick={() => handleSelect(opt.value)}
          >
            {opt.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
