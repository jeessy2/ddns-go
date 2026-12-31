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
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 44 44"
          fill="none"
          aria-hidden="true"
          className="h-7 w-7 shrink-0"
        >
          <defs>
            <linearGradient
              id="ddns-brand-grad"
              gradientUnits="userSpaceOnUse"
              x1="9"
              y1="5"
              x2="33"
              y2="38"
            >
              <stop stopColor="#57f6ff" />
              <stop offset=".49" stopColor="#13c2ff" />
              <stop offset="1" stopColor="#3168ff" />
            </linearGradient>
            <clipPath id="ddns-brand-clip" clipPathUnits="userSpaceOnUse">
              <path
                clipRule="evenodd"
                d="M-2-2H46V46H-2ZM1.96 34.98C12.94 33.81 36.11 21.12 42.75 12L37.25 8C31.78 15.52 10.36 27.25 1.24 28.22Z"
              />
            </clipPath>
          </defs>
          <g clipPath="url(#ddns-brand-clip)">
            <g
              stroke="url(#ddns-brand-grad)"
              strokeWidth="2.8"
              strokeLinecap="round"
              transform="rotate(-22 22 22)"
            >
              <circle cx="22" cy="22" r="16.5" />
              <ellipse cx="22" cy="22" rx="7.6" ry="16.5" />
              <path d="M9 12c7 4 19 4 26 0M9 32c7-4 19-4 26 0M5.5 22h33" />
            </g>
          </g>
          <path
            d="M2.7 27.7c-8 12.4 26.2-4.3 36.5-16.1"
            stroke="url(#ddns-brand-grad)"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx="39" cy="11.2" r="3.4" fill="#38eaff" />
        </svg>
        <span className="text-sm sm:text-base">DDNS-GO</span>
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
