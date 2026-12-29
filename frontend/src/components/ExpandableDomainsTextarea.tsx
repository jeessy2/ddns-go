import { useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n";

const DOMAIN_ROWS_COLLAPSED = 3;
const DOMAIN_ROWS_EXPANDED_MAX = 20;

function countLines(value: string): number {
  if (!value) return 1;
  return value.split(/\r\n|\r|\n/).length;
}

function countNonEmptyDomains(value: string): number {
  if (!value) return 0;
  return value
    .split(/\r\n|\r|\n/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

export function ExpandableDomainsTextarea({
  id,
  name,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);

  const rows = expanded
    ? Math.min(
        Math.max(countLines(value), DOMAIN_ROWS_COLLAPSED),
        DOMAIN_ROWS_EXPANDED_MAX
      )
    : DOMAIN_ROWS_COLLAPSED;

  const domainCount = countNonEmptyDomains(value);
  const toggleLabel = t(expanded ? "Collapse" : "Expand");

  return (
    <div className="relative">
      <Textarea
        id={id}
        name={name}
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="resize-none pr-10 font-mono text-sm leading-relaxed transition-all"
      />
      {domainCount > 0 && (
        <span className="pointer-events-none absolute right-9 bottom-2 rounded bg-muted/90 px-1.5 py-0.5 text-[11px] font-mono text-muted-foreground">
          {domainCount}
        </span>
      )}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            id={`${id}Expand`}
            aria-expanded={expanded}
            aria-controls={id}
            aria-label={toggleLabel}
            onClick={() => setExpanded((prev) => !prev)}
            className="absolute right-2 bottom-2 h-6 w-6 rounded-md bg-background/90 text-muted-foreground hover:text-primary"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">{toggleLabel}</TooltipContent>
      </Tooltip>
    </div>
  );
}
