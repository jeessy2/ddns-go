import { Monitor, Moon, Sun } from "lucide-react";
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
import { useI18n } from "@/lib/i18n";
import { type ThemeMode, useTheme } from "@/lib/theme";

const THEME_OPTIONS: {
  value: ThemeMode;
  labelKey: "ThemeSystem" | "ThemeLight" | "ThemeDark";
  Icon: typeof Monitor;
}[] = [
  { value: "auto", labelKey: "ThemeSystem", Icon: Monitor },
  { value: "light", labelKey: "ThemeLight", Icon: Sun },
  { value: "dark", labelKey: "ThemeDark", Icon: Moon },
];

export function ThemeButton() {
  const { mode, resolvedTheme, setThemeMode } = useTheme();
  const { t } = useI18n();

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              id="themeButton"
              aria-label={t("themeTooltip")}
              className="h-8 w-8 sm:h-9 sm:w-9 shrink-0"
            >
              {resolvedTheme === "dark" ? (
                <Moon className="h-4 w-4 text-sky-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">{t("themeTooltip")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        {THEME_OPTIONS.map(({ value, labelKey, Icon }) => (
          <DropdownMenuItem
            key={value}
            selected={mode === value}
            onClick={() => setThemeMode(value)}
          >
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span>{t(labelKey)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
