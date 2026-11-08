import { formatBce, type Entity } from "@/lib/entities";
import { ConfidenceLabel, EntityTypeBadge, EvidenceBadge } from "./badges";
import { PlaceList } from "./lists";
import { cn } from "@/lib/utils";

export function EntityCard({
  entity,
  onOpen,
  active,
}: {
  entity: Entity;
  onOpen: (id: string) => void;
  active?: boolean;
}) {
  const umbrella = entity.entity_type === "umbrella_term";
  return (
    <button
      type="button"
      onClick={() => onOpen(entity.id)}
      className={cn(
        "group flex h-full w-full flex-col rounded-md border bg-card p-5 text-left transition-colors hover:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        umbrella ? "border-dashed border-umbrella/40" : "border-border",
        active && "border-ring",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <EntityTypeBadge type={entity.entity_type} />
        <span className="text-xs tabular-nums text-muted-foreground">
          {formatBce(entity.start_year_bce, entity.end_year_bce)}
        </span>
      </div>
      <h3 className="mt-3 text-xl leading-snug group-hover:text-primary">{entity.canonical_name}</h3>
      {entity.subtype && <p className="mt-0.5 text-sm text-muted-foreground">{entity.subtype}</p>}
      <div className="mt-3">
        <PlaceList places={entity.places} compact />
      </div>
      {entity.notes && <p className="mt-3 line-clamp-1 text-sm italic text-foreground/80">{entity.notes}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
        <EvidenceBadge value={entity.entity_evidence_quality} />
        <ConfidenceLabel value={entity.provenance_confidence} />
      </div>
    </button>
  );
}
