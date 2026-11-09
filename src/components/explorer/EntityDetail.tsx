import type { ReactNode } from "react";
import { ENTITY_TYPE_LABEL, formatBce, isSupplementalCandidate, type Entity } from "@/lib/entities";
import { ConfidenceLabel, EntityTypeBadge, EvidenceBadge } from "./badges";
import { AliasList, ContactList, MovementList, PlaceList, RelationshipList, SourceList } from "./lists";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-5">
      <h2 className="mb-3 text-xs font-sans font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value ?? <span className="text-muted-foreground">Not recorded</span>}</dd>
    </div>
  );
}

export function EntityDetail({ entity, showSources = false }: { entity: Entity; showSources?: boolean }) {
  const umbrella = entity.entity_type === "umbrella_term";
  return (
    <article className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <EntityTypeBadge type={entity.entity_type} />
          {isSupplementalCandidate(entity) && (
            <span
              title="Supplemental candidate added for the V0.1 candidate review; not yet part of the approved master ontology."
              className="rounded-sm border border-dashed border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground"
            >
              Supplemental candidate
            </span>
          )}
        </div>
        <h1 className="mt-3 text-3xl leading-tight">{entity.canonical_name}</h1>
        {entity.subtype && <p className="mt-1 text-muted-foreground">{entity.subtype}</p>}
        <p className="mt-1 text-xs text-muted-foreground">ID {entity.id}</p>
      </header>

      {umbrella && (
        <div className="rounded-md border border-dashed border-umbrella/50 bg-umbrella-soft px-4 py-3 text-sm text-umbrella">
          <strong className="font-semibold">Umbrella term — not a single historical people.</strong> This is a historiographic or ambiguous label grouping several groups. It is not a society, population, culture or language, and its members are not assumed to share an identity.
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        <Field label="Entity type" value={ENTITY_TYPE_LABEL[entity.entity_type]} />
        <Field label="Subtype" value={entity.subtype} />
        <Field label="Attestation status" value={entity.attestation_status} />
        <Field label="Date range" value={formatBce(entity.start_year_bce, entity.end_year_bce)} />
        <Field label="Scope status" value={entity.scope_status} />
      </dl>

      <Section title="Evidence">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          <Field label="Entity evidence quality" value={<EvidenceBadge value={entity.entity_evidence_quality} />} />
          <Field label="Provenance confidence" value={<ConfidenceLabel value={entity.provenance_confidence} />} />
        </dl>
      </Section>

      <Section title="Notes & qualifications">
        {entity.notes ? (
          <p className="font-serif text-[15px] leading-relaxed">{entity.notes}</p>
        ) : (
          <p className="text-sm text-muted-foreground">No notes recorded.</p>
        )}
      </Section>

      <Section title="Places & regions">
        <PlaceList places={entity.places} />
      </Section>

      <Section title="Names & aliases">
        <AliasList names={entity.names} />
      </Section>

      <Section title="Relationships">
        <RelationshipList entityId={entity.id} showSources={showSources} />
      </Section>

      <Section title="Contacts">
        <ContactList entityId={entity.id} showSources={showSources} />
      </Section>

      <Section title="Movements">
        <MovementList entityId={entity.id} showSources={showSources} />
      </Section>

      {showSources && <SourceList entityId={entity.id} />}
    </article>
  );
}
