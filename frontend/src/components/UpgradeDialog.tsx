import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiGet, apiPost } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { UpdateCheckInfo } from "@/lib/types";

interface ApiResult<T> {
  Code: number;
  Msg: string;
  Data?: T;
}

let inFlightUpdateCheck: Promise<ApiResult<UpdateCheckInfo>> | null = null;

export function fetchUpdateCheck(): Promise<ApiResult<UpdateCheckInfo>> {
  if (!inFlightUpdateCheck) {
    inFlightUpdateCheck = apiGet<ApiResult<UpdateCheckInfo>>(
      "checkUpdate"
    ).finally(() => {
      inFlightUpdateCheck = null;
    });
  }
  return inFlightUpdateCheck;
}

export function UpgradeDialog({
  open,
  onOpenChange,
  currentVersion,
  cachedInfo,
  onInfoLoaded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentVersion: string;
  cachedInfo: UpdateCheckInfo | null;
  onInfoLoaded: (info: UpdateCheckInfo) => void;
}) {
  const { t } = useI18n();
  const [checking, setChecking] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [info, setInfo] = useState<UpdateCheckInfo | null>(cachedInfo);
  const onInfoLoadedRef = useRef(onInfoLoaded);
  onInfoLoadedRef.current = onInfoLoaded;
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (cachedInfo) {
      setInfo(cachedInfo);
      setErrorMsg(null);
    }
  }, [cachedInfo]);

  const runCheck = useCallback(async () => {
    setChecking(true);
    setErrorMsg(null);
    try {
      const resp = await fetchUpdateCheck();
      if (resp.Code !== 200 || !resp.Data) {
        setErrorMsg(resp.Msg || "Failed to check updates");
        return;
      }
      setInfo(resp.Data);
      onInfoLoadedRef.current(resp.Data);
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (
      justOpened &&
      !cachedInfo &&
      !info &&
      !checking &&
      !upgrading &&
      !restarting
    ) {
      runCheck();
    }
  }, [cachedInfo, checking, info, open, restarting, runCheck, upgrading]);

  const waitForServerRestart = useCallback(async () => {
    for (let attempt = 0; attempt < 25; attempt++) {
      await new Promise((r) => setTimeout(r, 1500));
      try {
        const resp = await fetch("./login", {
          method: "GET",
          cache: "no-store",
        });
        if (resp.ok || resp.status === 307 || resp.status === 302) {
          window.location.reload();
          return;
        }
      } catch {
        // Server is restarting, keep polling
      }
    }
    window.location.reload();
  }, []);

  const handleUpgrade = async () => {
    if (upgrading || restarting) return;
    setUpgrading(true);
    setErrorMsg(null);
    try {
      const resp = await apiPost<ApiResult<UpdateCheckInfo>>("update", {});
      if (resp.Code !== 200) {
        setErrorMsg(resp.Msg || "Upgrade failed");
        toast.error(resp.Msg || "Upgrade failed", { duration: 5000 });
        setUpgrading(false);
        return;
      }
      setUpgrading(false);
      setRestarting(true);
      toast.success(t("RestartingWait"), { duration: 6000 });
      await waitForServerRestart();
    } catch (err) {
      setErrorMsg(String(err));
      setUpgrading(false);
    }
  };

  const busy = upgrading || restarting;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowUpCircle className="h-5 w-5 text-primary" />
            <span>{t("UpgradeTitle")}</span>
          </DialogTitle>
          <DialogDescription>{t("UpgradeSubtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current vs Latest Version Comparison */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/80 bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">
                {t("CurrentVersion")}
              </div>
              <div className="mt-1 font-mono text-sm font-semibold">
                {info?.currentVersion || currentVersion || "DEV"}
              </div>
            </div>

            <div className="rounded-lg border border-border/80 bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">
                {t("LatestVersion")}
              </div>
              <div className="mt-1 flex items-center gap-2 font-mono text-sm font-semibold">
                {checking && !info?.latestVersion ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : (
                  <span>{info?.latestVersion || "-"}</span>
                )}
                {info?.hasUpdate && (
                  <Badge variant="success" className="text-[10px] px-1.5 py-0">
                    NEW
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Status / Environment Alert */}
          {restarting ? (
            <Alert variant="info">
              <Loader2 className="h-4 w-4 animate-spin" />
              <div className="leading-relaxed font-medium">
                {t("RestartingWait")}
              </div>
            </Alert>
          ) : upgrading ? (
            <Alert variant="info">
              <Loader2 className="h-4 w-4 animate-spin" />
              <div className="leading-relaxed font-medium">
                {t("UpgradingBinary")}
              </div>
            </Alert>
          ) : checking ? (
            <Alert>
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <div>{t("CheckingUpdate")}</div>
            </Alert>
          ) : errorMsg ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <div className="break-all leading-relaxed">{errorMsg}</div>
            </Alert>
          ) : info ? (
            info.inDocker ? (
              <Alert variant="info">
                <Info className="h-4 w-4" />
                <div className="leading-relaxed">{t("DockerUpgradeHint")}</div>
              </Alert>
            ) : info.isDevVersion ? (
              <Alert>
                <Info className="h-4 w-4" />
                <div className="leading-relaxed">{t("DevUpgradeHint")}</div>
              </Alert>
            ) : info.hasUpdate ? (
              <Alert variant="info">
                <ArrowUpCircle className="h-4 w-4" />
                <div className="leading-relaxed">{t("NewVersionReady")}</div>
              </Alert>
            ) : (
              <Alert>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <div className="leading-relaxed">{t("AlreadyLatest")}</div>
              </Alert>
            )
          ) : null}

          {/* Release Notes & GitHub Release Link */}
          {info?.releaseNotes && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {t("ReleaseNotes")}
                </span>
                {info.releaseURL && (
                  <a
                    href={info.releaseURL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>{t("ViewOnGitHub")}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="max-h-44 overflow-y-auto rounded-lg border border-border/80 bg-muted/40 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
                {info.releaseNotes.trim()}
              </div>
            </div>
          )}

          {!info?.releaseNotes && info?.releaseURL && (
            <div>
              <a
                href={info.releaseURL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <span>{t("ViewOnGitHub")}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={checking || busy}
            onClick={runCheck}
          >
            <RefreshCw
              className={checking ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
            />
            <span>{t("CheckAgain")}</span>
          </Button>

          {info?.canUpdate ? (
            <Button
              type="button"
              size="sm"
              id="confirmUpgradeBtn"
              disabled={checking || busy}
              onClick={handleUpgrade}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowUpCircle className="h-3.5 w-3.5" />
              )}
              <span>{t("UpgradeNow")}</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {t("OK")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
