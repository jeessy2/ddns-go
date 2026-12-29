import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import type { BootData } from "@/lib/types";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import "./index.css";

function getBootData(): BootData {
  if (window.__DDNS_GO_BOOT__) {
    return window.__DDNS_GO_BOOT__;
  }
  const bootEl = document.getElementById("ddns-go-boot");
  if (bootEl && bootEl.textContent) {
    try {
      return JSON.parse(bootEl.textContent) as BootData;
    } catch {
      // fallback below
    }
  }
  // Fallback for local standalone Vite preview
  if (window.location.pathname.endsWith("/login")) {
    return {
      page: "login",
      emptyUser: false,
      lang: "zh",
      version: "DEV",
    };
  }
  return {
    page: "writing",
    version: "DEV",
    lang: "zh",
    notAllowWanAccess: true,
    username: "admin",
    webhookURL: "",
    webhookRequestBody: "",
    webhookHeaders: "",
    dnsConf: [],
    ipv4: [],
    ipv6: [],
    allInterfaces: [],
  };
}

const boot = getBootData();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <I18nProvider initialServerLang={boot.lang}>
        <TooltipProvider delayDuration={200}>
          {boot.page === "login" ? (
            <LoginPage boot={boot} />
          ) : (
            <DashboardPage boot={boot} />
          )}
          <Toaster />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  </React.StrictMode>
);
