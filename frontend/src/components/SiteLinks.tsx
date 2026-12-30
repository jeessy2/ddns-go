import { Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { docs, website } from "@/lib/website";

export function SiteLinks() {
  const { lang, t } = useI18n();
  return (
    <div className="col-span-2 flex items-center justify-between lg:contents">
      <a
        href={website(lang)}
        target="_blank"
        rel="noreferrer"
        className="flex shrink-0 items-center gap-2 rounded-lg font-bold tracking-tight text-foreground transition-colors hover:text-primary"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <Globe className="h-4 w-4" />
        </span>
        <span className="text-sm sm:text-base">DDNS-GO</span>
        <span className="text-xs font-medium text-primary">{t("Website")}</span>
      </a>
      <a
        href={docs(lang)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-8 items-center justify-self-end whitespace-nowrap rounded-md text-xs font-medium text-muted-foreground hover:text-primary sm:text-sm lg:order-1 lg:ml-3"
      >
        {t("Docs")}
      </a>
    </div>
  );
}
