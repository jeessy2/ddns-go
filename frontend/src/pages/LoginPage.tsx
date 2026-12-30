import React, { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { LangSelector } from "@/components/LangSelector";
import { SiteLinks } from "@/components/SiteLinks";
import { ThemeButton } from "@/components/ThemeButton";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { LoginBootData } from "@/lib/types";

export function LoginPage({ boot }: { boot: LoginBootData }) {
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      const resp = await apiPost<{ Code: number; Msg: string; Data?: string }>(
        "loginFunc",
        {
          Username: username,
          Password: password,
        }
      );

      if (boot.lang) {
        try {
          localStorage.setItem("lang", boot.lang);
        } catch {
          // ignore
        }
      }

      if (resp.Code !== 200) {
        toast.error(resp.Msg || "Login failed", { duration: 5000 });
      } else {
        window.location.href = "./";
      }
    } catch (err) {
      toast.error(String(err), { duration: 5000 });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      {/* Subtle ambient background accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-primary/8 via-primary/3 to-transparent"
      />

      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto grid min-h-14 max-w-5xl grid-cols-[1fr_auto] items-center gap-2 px-3.5 py-2 sm:px-6 lg:flex">
          <SiteLinks />
          <div className="flex min-w-0">
            {boot.version && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                {boot.version}
              </Badge>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 lg:order-2">
            <LangSelector syncBackend={false} />
            <ThemeButton />
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <Card className="w-full max-w-md shadow-lg border-border/80">
          <CardHeader className="space-y-2 pb-4 text-center">
            <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl font-bold tracking-tight">
              {t("Login")}
            </CardTitle>
            <CardDescription>{t("LoginSubtitle")}</CardDescription>
          </CardHeader>

          <CardContent>
            {boot.emptyUser && (
              <Alert variant="info" className="mb-5 text-left">
                <ShieldCheck className="h-4 w-4" />
                <div className="leading-relaxed">{t("LoginInitHint")}</div>
              </Alert>
            )}

            <form id="login" onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="Username">{t("Username")}</Label>
                <Input
                  id="Username"
                  name="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="Password">{t("Password")}</Label>
                <div className="relative">
                  <Input
                    id="Password"
                    name="Password"
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={
                      boot.emptyUser ? "new-password" : "current-password"
                    }
                    className="pr-9"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPwd((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPwd ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="login_btn mt-2 w-full font-semibold"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t(boot.emptyUser ? "LoginInit" : "Login")}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
