import { useState } from "react";
import { EVIDENCE_CLASS_LABEL, isSourced, type EvidenceClass, type LhAssertion, type LhExperience, type LhHotspot, type LhMedia, type LhSource } from "@/lib/living-history";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function ExperienceView({ experience }: { experience: LhExperience }) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const scene = experience.scenes[sceneIdx];
  const [activeId, setActiveId] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const [ratio, setRatio] = useState(16 / 9);
  if (!scene) return <p className="mt-6 text-muted-foreground">No scenes recorded.</p>;
  const active = scene.hotspots.find((h) => h.id === activeId) ?? null;
  const all = scene.hotspots.flatMap((h) => h.assertions);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        {/* The stage's aspect matches the image so hotspot percentages map to image content, never letterboxing. */}
        <div className="relative w-full overflow-hidden rounded-md border border-border bg-secondary" style={{ aspectRatio: ratio }}>
          {scene.hero ? (
            <img src={scene.hero.url} alt={scene.hero.title} className="absolute inset-0 h-full w-full object-cover"
              onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); }} />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,var(--secondary)_0_14px,var(--muted)_14px_28px)] p-6 text-center">
              <div className="rounded-md border border-dashed border-border bg-background/90 px-5 py-4">
                <p className="font-serif text-lg">Reconstruction pending archaeological review</p>
                <p className="mt-1 text-xs text-muted-foreground">No image has been approved for this scene.</p>
              </div>
            </div>
          )}
          {scene.hotspots.map((h, i) => (
            <button key={h.id} type="button" onClick={() => setActiveId(h.id)}
              aria-label={`${h.label}${h.assertions.length ? "" : " — pending review"}`} aria-pressed={activeId === h.id}
              className={cn("absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-background text-sm font-semibold shadow-md transition-transform motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
                activeId === h.id ? "scale-110 bg-primary text-primary-foreground" : "bg-foreground/80 text-background hover:scale-105")}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}>
              {i + 1}
            </button>
          ))}
          {scene.hero?.media_kind === "reconstruction" && (
            <span className="absolute bottom-2 left-2 rounded-sm bg-background/90 px-2 py-0.5 text-[11px] font-medium">Interpretive reconstruction</span>
          )}
        </div>
        {scene.hero && (
          <div className="space-y-1">
            <p className="text-sm leading-relaxed">{scene.hero.attribution_text}</p>
            {scene.hero.review_status !== "verified" && (
              <p className="text-xs font-medium text-primary">Image pending rights and archaeological review — draft preview only.</p>
            )}
            <MediaCredit media={scene.hero} />
          </div>
        )}
        <p className="text-xs italic text-muted-foreground">{scene.disclaimer}</p>
        <EvidencePanel assertions={all} />
      </div>

      <nav aria-label="Scene navigation" className="space-y-4">
        {experience.scenes.length > 1 && (
          <ol className="space-y-1">{experience.scenes.map((s, i) => (
            <li key={s.id}><button type="button" onClick={() => { setSceneIdx(i); setActiveId(null); }}
              className={cn("min-h-11 w-full rounded-md px-3 text-left text-sm", i === sceneIdx ? "bg-secondary font-medium" : "hover:bg-secondary/60")}>{s.title}</button></li>
          ))}</ol>
        )}
        <div>
          <h2 className="font-serif text-xl">{scene.title}</h2>
          {scene.description && <p className="mt-1 text-sm text-muted-foreground">{scene.description}</p>}
        </div>
        <ol className="space-y-1">{scene.hotspots.map((h, i) => (
          <li key={h.id}><button type="button" onClick={() => setActiveId(h.id)}
            className={cn("flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm", activeId === h.id ? "bg-secondary font-medium" : "hover:bg-secondary/60")}>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-foreground/80 text-xs text-background">{i + 1}</span>{h.label}
          </button></li>
        ))}</ol>
        {!isMobile && active && <div className="rounded-md border border-border p-4"><HotspotDetail hotspot={active} /></div>}
      </nav>

      {isMobile && (
        <Sheet open={!!active} onOpenChange={(o) => !o && setActiveId(null)}>
          <SheetContent side="bottom" className="max-h-[75dvh] overflow-y-auto">
            <SheetHeader><SheetTitle className="font-serif">{active?.label}</SheetTitle></SheetHeader>
            {active && <div className="mt-3"><HotspotDetail hotspot={active} hideTitle /></div>}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

function HotspotDetail({ hotspot, hideTitle }: { hotspot: LhHotspot; hideTitle?: boolean }) {
  return (
    <div className="space-y-4">
      {!hideTitle && <h3 className="font-serif text-lg">{hotspot.label}</h3>}
      {hotspot.summary && <p className="text-sm text-muted-foreground">{hotspot.summary}</p>}
      {hotspot.media.map((m) => (
        <figure key={m.id} className="space-y-1">
          <img src={m.url} alt={m.title} className="w-full rounded-sm border border-border" loading="lazy" />
          {m.media_kind === "reconstruction" && <p className="text-[11px] font-medium">Interpretive reconstruction</p>}
          <MediaCredit media={m} />
        </figure>
      ))}
      {hotspot.assertions.length ? hotspot.assertions.map((a) => <AssertionItem key={a.id} a={a} />)
        : <p className="rounded-sm border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">No verified claims yet — pending review.</p>}
    </div>
  );
}

function MediaCredit({ media }: { media: LhMedia }) {
  return (
    <p className="text-[11px] leading-relaxed text-muted-foreground">
      © {media.rights_holder} ·{" "}
      {media.license_url ? <a href={media.license_url} target="_blank" rel="noreferrer" className="underline">{media.license_name}</a> : media.license_name}
      {media.object_identifier && <> · {media.object_identifier}</>}
      {" · "}<a href={media.source_page_url} target="_blank" rel="noreferrer" className="underline">Source page</a>
    </p>
  );
}

const CLASS_STYLE: Record<EvidenceClass, string> = {
  direct: "border-evidence-green text-foreground",
  inferred: "border-evidence-yellow text-foreground",
  speculative: "border-dashed border-muted-foreground text-muted-foreground",
};

function AssertionItem({ a }: { a: LhAssertion }) {
  return (
    <div className="space-y-1">
      <span className={cn("inline-block rounded-sm border px-1.5 py-0.5 text-[10px] uppercase tracking-wider", CLASS_STYLE[a.evidence_class])}>
        {EVIDENCE_CLASS_LABEL[a.evidence_class]}
      </span>
      <p className="font-serif text-[15px] leading-relaxed">{a.statement}</p>
      {a.qualification && <p className="text-xs text-muted-foreground">{a.qualification}</p>}
      {isSourced(a) ? <ol className="list-decimal space-y-1 pl-4 text-xs text-muted-foreground">{a.sources.map((s) => <li key={s.id}><Citation s={s} /></li>)}</ol>
        : <p className="text-xs italic text-muted-foreground">Unsourced</p>}
    </div>
  );
}

export function Citation({ s }: { s: LhSource }) {
  const parts = [s.journal, s.volume && `vol. ${s.volume}`, s.issue && `no. ${s.issue}`, s.pages && `pp. ${s.pages}`, s.publisher].filter(Boolean);
  return (
    <span>
      {s.authors && <>{s.authors}{s.publication_year ? ` (${s.publication_year})` : ""}. </>}
      {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="italic underline">{s.title}</a> : <span className="italic">{s.title}</span>}
      {parts.length > 0 && <>. {parts.join(", ")}</>}
      {s.doi && <> · doi:{s.doi}</>}
      {s.citation_detail && <> · {s.citation_detail}</>}
    </span>
  );
}

function EvidencePanel({ assertions }: { assertions: LhAssertion[] }) {
  const groups = (Object.keys(EVIDENCE_CLASS_LABEL) as EvidenceClass[]).map((c) => [c, assertions.filter((a) => a.evidence_class === c)] as const);
  return (
    <section className="rounded-md border border-border p-4">
      <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Evidence &amp; uncertainty</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {groups.map(([c, list]) => (
          <div key={c}>
            <h3 className="text-sm font-medium">{EVIDENCE_CLASS_LABEL[c]}s</h3>
            {list.length ? <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">{list.map((a) => <li key={a.id}>{a.statement}</li>)}</ul>
              : <p className="mt-1 text-xs text-muted-foreground">None verified yet.</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
