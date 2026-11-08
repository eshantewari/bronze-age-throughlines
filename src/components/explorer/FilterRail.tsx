import {
  CONFIDENCE_LEVELS,
  ENTITY_TYPES,
  ENTITY_TYPE_LABEL,
  EVIDENCE_LABEL,
  EVIDENCE_LEVELS,
  type Filters,
} from "@/lib/entities";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

function toggle<T>(arr: T[], v: T) {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      {label}
    </label>
  );
}

export function FilterRail({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const num = (v: string) => (v.trim() === "" || isNaN(Number(v)) ? null : Number(v));
  return (
    <div className="space-y-7">
      <div>
        <label htmlFor="search" className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Search
        </label>
        <Input
          id="search"
          placeholder="Names and aliases…"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="bg-card"
        />
      </div>
      <Group title="Entity type">
        {ENTITY_TYPES.map((t) => (
          <Check
            key={t}
            id={`t-${t}`}
            label={ENTITY_TYPE_LABEL[t]}
            checked={filters.types.includes(t)}
            onChange={() => onChange({ ...filters, types: toggle(filters.types, t) })}
          />
        ))}
      </Group>
      <Group title="Evidence quality">
        {EVIDENCE_LEVELS.map((v) => (
          <Check
            key={v}
            id={`e-${v}`}
            label={EVIDENCE_LABEL[v]}
            checked={filters.evidence.includes(v)}
            onChange={() => onChange({ ...filters, evidence: toggle(filters.evidence, v) })}
          />
        ))}
      </Group>
      <Group title="Provenance confidence">
        {CONFIDENCE_LEVELS.map((v) => (
          <Check
            key={v}
            id={`c-${v}`}
            label={v.charAt(0).toUpperCase() + v.slice(1)}
            checked={filters.confidence.includes(v)}
            onChange={() => onChange({ ...filters, confidence: toggle(filters.confidence, v) })}
          />
        ))}
      </Group>
      <Group title="Date range (BCE)">
        <div className="flex items-center gap-2">
          <Input
            aria-label="From year BCE"
            inputMode="numeric"
            placeholder="From, e.g. 3000"
            value={filters.fromBce ?? ""}
            onChange={(e) => onChange({ ...filters, fromBce: num(e.target.value) })}
            className="bg-card"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            aria-label="To year BCE"
            inputMode="numeric"
            placeholder="To, e.g. 1200"
            value={filters.toBce ?? ""}
            onChange={(e) => onChange({ ...filters, toBce: num(e.target.value) })}
            className="bg-card"
          />
        </div>
        <p className="text-xs text-muted-foreground">Shows entities whose span overlaps this range.</p>
      </Group>
      <Button
        variant="outline"
        className="w-full"
        onClick={() =>
          onChange({ search: "", types: [], evidence: [], confidence: [], fromBce: null, toBce: null })
        }
      >
        Reset filters
      </Button>
    </div>
  );
}
