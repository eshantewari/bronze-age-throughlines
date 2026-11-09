import { Button } from "@/components/ui/button";
import { ENTITY_TYPE_LABEL, formatBce, type Entity } from "@/lib/entities";
import { EvidenceBadge } from "./badges";

export function AtlasFallback({ entities, selectedId, onSelect, onRetry }: {
  entities: Entity[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onRetry: () => void;
}) {
  return (
    <section aria-label="Atlas without WebGL" className="flex h-full min-h-0 flex-col bg-background text-foreground">
      <header className="shrink-0 border-b border-border pb-4">
        <h2 className="font-serif text-xl">Explore the atlas</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This browser could not start the interactive map. A work security environment may restrict WebGL.
          The records, search and timeline are still available.
        </p>
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>Retry map</Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pt-2">
        {entities.length === 0 ? <p className="py-4 text-sm text-muted-foreground">No matching entities in this time window.</p> : (
          <ul className="divide-y divide-border">
            {entities.map((entity) => (
              <li key={entity.id}>
                <Button variant="ghost" aria-pressed={selectedId === entity.id} onClick={() => onSelect(entity.id)}
                  className="h-auto w-full flex-col items-start gap-1 whitespace-normal rounded-none px-2 py-3 text-left">
                  <span className="font-serif text-lg">{entity.canonical_name}</span>
                  <span className="text-xs text-muted-foreground">{ENTITY_TYPE_LABEL[entity.entity_type]} · {formatBce(entity.start_year_bce, entity.end_year_bce)}</span>
                  <EvidenceBadge value={entity.entity_evidence_quality} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}