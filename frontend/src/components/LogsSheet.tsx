import { useEffect, useRef, useState } from "react";
import { Loader2, Terminal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 639px)");
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return isMobile;
}

export function LogsSheet({
  open,
  onOpenChange,
  logs,
  onClear,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  logs: string[];
  onClear: () => Promise<void>;
}) {
  const { t } = useI18n();
  const isMobile = useIsMobile();
  const [clearing, setClearing] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 24;
  };

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (!el) return;
    if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs, open]);

  useEffect(() => {
    if (open) {
      stickToBottomRef.current = true;
      requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      });
    }
  }, [open]);

  const handleClear = async () => {
    setClearing(true);
    try {
      await onClear();
    } finally {
      setClearing(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={
          isMobile
            ? "flex h-[82vh] flex-col p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            : "flex h-full flex-col p-6"
        }
      >
        <SheetHeader className="pr-6">
          <SheetTitle className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-primary" />
            <span>{t("Logs")}</span>
            {logs.length > 0 && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                {logs.length}
              </span>
            )}
          </SheetTitle>
          <SheetDescription>{t("LogsDesc")}</SheetDescription>
        </SheetHeader>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          id="logs"
          className="my-2 flex-1 overflow-y-auto rounded-lg border border-border bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-100 shadow-inner"
        >
          {logs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-zinc-500">
              {t("NoLogs")}
            </div>
          ) : (
            <div className="space-y-1">
              {logs.map((line, index) => (
                <div
                  key={index}
                  className="whitespace-pre-wrap break-all border-b border-zinc-900/80 pb-1 last:border-none"
                >
                  {line.trimEnd()}
                </div>
              ))}
            </div>
          )}
        </div>

        <SheetFooter>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            id="clearLogBtn"
            disabled={clearing || logs.length === 0}
            onClick={handleClear}
          >
            {clearing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            <span>{t("Clear")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            id="closeLogBtn"
            onClick={() => onOpenChange(false)}
          >
            {t("OK")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
