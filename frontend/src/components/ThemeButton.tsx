import { useRef } from "react";
import { Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

export function ThemeButton() {
  const { mode, resolvedTheme, toggleTheme, resetToAuto } = useTheme();
  const { t } = useI18n();
  const timerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  const startPress = () => {
    longPressedRef.current = false;
    timerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      resetToAuto();
      toast.success(t("ThemeRestoredAuto"), { duration: 2000 });
    }, 800);
  };

  const endPress = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!longPressedRef.current) {
      toggleTheme();
    }
  };

  const cancelPress = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          id="themeButton"
          aria-label="Toggle theme"
          className="relative h-8 w-8 sm:h-9 sm:w-9 shrink-0"
          onMouseDown={startPress}
          onMouseUp={endPress}
          onMouseLeave={cancelPress}
          onTouchStart={(e) => {
            e.preventDefault();
            startPress();
          }}
          onTouchMove={cancelPress}
          onTouchEnd={endPress}
          onTouchCancel={cancelPress}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleTheme();
            }
          }}
        >
          {resolvedTheme === "dark" ? (
            <Moon className="h-4 w-4 text-sky-400" />
          ) : (
            <Sun className="h-4 w-4 text-amber-500" />
          )}
          {mode === "auto" && (
            <span
              className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-primary/80"
              aria-hidden="true"
            />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t("themeTooltip")}</TooltipContent>
    </Tooltip>
  );
}
