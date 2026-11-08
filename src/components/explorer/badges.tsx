import { cn } from "@/lib/utils";
import {
  ENTITY_TYPE_LABEL,
  EVIDENCE_LABEL,
  type ConfidenceLevel,
  type EntityType,
  type EvidenceQuality,
} from "@/lib/entities";

const dot: Record<EvidenceQuality, string> = {
  green: "bg-evidence-green",
  yellow: "bg-evidence-yellow",
  red: "bg-evidence-red",
};
const soft: Record<EvidenceQuality, string> = {
  green: "bg-evidence-green-soft",
  yellow: "bg-evidence-yellow-soft",
  red: "bg-evidence-red-soft",
};

export function EvidenceBadge({ value, className }: { value: EvidenceQuality | null; className?: string }) {
  if (!value)
    return <span className={cn("text-xs text-muted-foreground", className)}>Evidence not assessed</span>;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs text-foreground",
        soft[value],
        className,
      )}
      title="Entity evidence quality"
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dot[value])} aria-hidden />
      {EVIDENCE_LABEL[value]}
    </span>
  );
}

export function ConfidenceLabel({ value, className }: { value: ConfidenceLevel | null; className?: string }) {
  const bars = value === "high" ? 3 : value === "medium" ? 2 : value === "low" ? 1 : 0;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}
      title="Provenance confidence"
    >
      <span className="inline-flex items-end gap-px" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("w-[3px] rounded-[1px]", i <= bars ? "bg-foreground/70" : "bg-border")}
            style={{ height: 4 + i * 3 }}
          />
        ))}
      </span>
      {value ? `${value.charAt(0).toUpperCase()}${value.slice(1)} provenance` : "Provenance unknown"}
    </span>
  );
}

export function EntityTypeBadge({ type, className }: { type: EntityType; className?: string }) {
  const umbrella = type === "umbrella_term";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wider",
        umbrella
          ? "border border-dashed border-umbrella/50 bg-umbrella-soft text-umbrella"
          : "bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {ENTITY_TYPE_LABEL[type]}
    </span>
  );
}
