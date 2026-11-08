import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  NAME_TYPE_LABEL,
  formatBce,
  groupNames,
  relationshipsQuery,
  entitySourcesQuery,
  movementsQuery,
  contactsQuery,
  type EntityName,
  type PlaceLink,
} from "@/lib/entities";
import { ConfidenceLabel, EntityTypeBadge, EvidenceBadge } from "./badges";
import { cn } from "@/lib/utils";

const SOURCE_ANCHOR_NOTE = "Candidate V0.1 source anchor; row-level citation refinement pending.";

export function PlaceList({ places, compact }: { places: PlaceLink[]; compact?: boolean }) {
  if (!places.length) return <p className="text-sm text-muted-foreground">No regions recorded.</p>;
  if (compact)
    return (
      <p className="text-sm text-muted-foreground">{places.map((p) => p.place_name).join(" · ")}</p>
    );
  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {places.map((p) => (
        <li key={p.id} className="px-3 py-2.5 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-medium">{p.place_name}</span>
            <span className="text-xs text-muted-foreground">
              {p.relationship_type.replace(/_/g, " ")}
              {(p.start_year_bce ?? p.end_year_bce) !== null && ` · ${formatBce(p.start_year_bce, p.end_year_bce)}`}
            </span>
          </div>
          {p.qualification && <p className="mt-1 text-xs text-muted-foreground">{p.qualification}</p>}
          {p.notes && <p className="mt-1 text-xs text-muted-foreground">{p.notes}</p>}
        </li>
      ))}
    </ul>
  );
}

export function AliasList({ names }: { names: EntityName[] }) {
  const groups = groupNames(names).filter(([t]) => t !== "canonical");
  if (!groups.length) return <p className="text-sm text-muted-foreground">No aliases recorded.</p>;
  return (
    <dl className="space-y-3">
      {groups.map(([type, items]) => {
        const contested = type === "contested_label" || type === "deprecated_term";
        return (
          <div key={type} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
            <dt className={cn("text-xs uppercase tracking-wider text-muted-foreground", contested && "text-evidence-red")}>
              {NAME_TYPE_LABEL[type]}
            </dt>
            <dd className="space-y-1">
              {items.map((n) => (
                <div key={n.id} className="text-sm">
                  <span className={cn(contested && "italic")}>{n.name}</span>
                  {contested && (
                    <span className="ml-2 rounded-sm border border-evidence-red/40 px-1 text-[10px] uppercase tracking-wider text-evidence-red">
                      contested
                    </span>
                  )}
                  {n.notes && <p className="text-xs text-muted-foreground">{n.notes}</p>}
                </div>
              ))}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function SourceList({ entityId }: { entityId: string }) {
  const { data } = useQuery(entitySourcesQuery(entityId));
  if (!data?.length) return null;
  return (
    <section className="border-t border-border pt-5">
      <h2 className="mb-3 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Sources</h2>
      <ul className="space-y-2 text-sm">
        {data.map((s) => (
          <li key={s.id}>
            {s.authors && <span>{s.authors}{s.publication_year ? ` (${s.publication_year})` : ""}. </span>}
            {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="italic underline-offset-4 hover:underline">{s.title}</a> : <span className="italic">{s.title}</span>}
            {s.citation_detail && <span className="text-muted-foreground">, {s.citation_detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RelationshipList({ entityId }: { entityId: string }) {
  const { data, isPending, error } = useQuery(relationshipsQuery(entityId));
  if (isPending) return <p className="text-sm text-muted-foreground">Loading relationships…</p>;
  if (error) return <p className="text-sm text-destructive">Relationships could not be loaded.</p>;
  if (!data.length)
    return (
      <div className="rounded-md border border-dashed border-border bg-muted/50 px-4 py-5">
        <p className="text-sm font-medium">Curated relationships have not yet been added.</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Links between entities appear only once they are separately sourced and reviewed.
        </p>
      </div>
    );
  return (
    <ul className="space-y-3">
      {data.map((r) => (
        <li key={r.id} className="rounded-md border border-border p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">{r.label}</span>
            <Link to="/entity/$id" params={{ id: r.other.id }} className="font-medium underline-offset-4 hover:underline">
              {r.other.canonical_name}
            </Link>
            <EntityTypeBadge type={r.other.entity_type} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <EvidenceBadge value={r.evidence_quality} />
            <ConfidenceLabel value={r.provenance_confidence} />
            {(r.start_year_bce ?? r.end_year_bce) !== null && (
              <span className="text-xs text-muted-foreground">{formatBce(r.start_year_bce, r.end_year_bce)}</span>
            )}
          </div>
          {r.qualification && <p className="mt-2 text-sm">{r.qualification}</p>}
          {r.notes && <p className="mt-1 text-sm text-muted-foreground">{r.notes}</p>}
          {r.sources.length > 0 && (
            <ul className="mt-2 text-xs text-muted-foreground">
              {r.sources.map((s) => (
                <li key={s.id}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                  {s.citation_detail && `, ${s.citation_detail}`}
                </li>
              ))}
            </ul>
          )}
          {r.sources.length > 0 && (
            <p className="mt-2 text-[11px] italic text-muted-foreground">{SOURCE_ANCHOR_NOTE}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ContactList({ entityId }: { entityId: string }) {
  const { data, isPending } = useQuery(contactsQuery());
  if (isPending) return <p className="text-sm text-muted-foreground">Loading contacts…</p>;
  const items = (data ?? []).filter((c) => c.a.id === entityId || c.b.id === entityId);
  if (!items.length) return <p className="text-sm text-muted-foreground">No sourced contacts recorded.</p>;
  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Contact indicates evidence of interaction; it does not imply migration or directional influence.
      </p>
      <ul className="space-y-3">
        {items.map((c) => {
          const other = c.a.id === entityId ? c.b : c.a;
          return (
            <li key={c.id} className="rounded-md border border-border p-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">{c.label}</span>
                <Link to="/entity/$id" params={{ id: other.id }} className="font-medium underline-offset-4 hover:underline">
                  {other.canonical_name}
                </Link>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <EvidenceBadge value={c.evidence_quality} />
                <ConfidenceLabel value={c.provenance_confidence} />
                {(c.start_year_bce ?? c.end_year_bce) !== null && (
                  <span className="text-xs text-muted-foreground">{formatBce(c.start_year_bce, c.end_year_bce)}</span>
                )}
              </div>
              {c.qualification && <p className="mt-2 text-sm">{c.qualification}</p>}
              {c.notes && <p className="mt-1 text-sm text-muted-foreground">{c.notes}</p>}
              {c.sources.length > 0 && (
                <ul className="mt-2 text-xs text-muted-foreground">
                  {c.sources.map((s) => (
                    <li key={s.id}>
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                          {s.title}
                        </a>
                      ) : (
                        s.title
                      )}
                      {s.citation_detail && `, ${s.citation_detail}`}
                    </li>
                  ))}
                </ul>
              )}
              {c.sources.length > 0 && (
                <p className="mt-2 text-[11px] italic text-muted-foreground">{SOURCE_ANCHOR_NOTE}</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MovementList({ entityId }: { entityId: string }) {
  const { data, isPending } = useQuery(movementsQuery());
  if (isPending) return <p className="text-sm text-muted-foreground">Loading movements…</p>;
  const items = (data ?? []).filter((m) => m.entity_id === entityId);
  if (!items.length) return <p className="text-sm text-muted-foreground">No sourced movements recorded.</p>;
  return (
    <ul className="space-y-3">
      {items.map((m) => (
        <li key={m.id} className="rounded-md border border-border p-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{m.type_label}</p>
          <p className="mt-1 text-sm font-medium">
            {m.origin?.name ?? "Unrecorded origin"} → {m.destination?.name ?? "Unrecorded destination"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <EvidenceBadge value={m.evidence_quality} />
            <ConfidenceLabel value={m.provenance_confidence} />
            <span className="text-xs text-muted-foreground">{formatBce(m.start_year_bce, m.end_year_bce)}</span>
          </div>
          {m.qualification && <p className="mt-2 text-sm">{m.qualification}</p>}
          {m.sources.length > 0 && (
            <ul className="mt-2 text-xs text-muted-foreground">
              {m.sources.map((s) => (
                <li key={s.id}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                  {s.citation_detail && `, ${s.citation_detail}`}
                </li>
              ))}
            </ul>
          )}
          {m.sources.length > 0 && (
            <p className="mt-2 text-[11px] italic text-muted-foreground">{SOURCE_ANCHOR_NOTE}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
