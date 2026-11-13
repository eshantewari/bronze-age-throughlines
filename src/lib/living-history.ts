import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { overlapsWindow } from "@/lib/entities";

export type EvidenceClass = "direct" | "inferred" | "speculative";
export const EVIDENCE_CLASS_LABEL: Record<EvidenceClass, string> = {
  direct: "Archaeological observation",
  inferred: "Regional inference",
  speculative: "Imaginative detail",
};

export interface LhSource {
  id: number; title: string; authors: string | null; publication_year: number | null;
  journal: string | null; volume: string | null; issue: string | null; pages: string | null;
  doi: string | null; publisher: string | null; url: string | null; citation_detail: string | null;
}
export interface LhAssertion {
  id: string; statement: string; evidence_class: EvidenceClass; geographic_scope: string;
  qualification: string | null; review_status: string; sources: LhSource[];
}
export interface LhMedia {
  id: string; media_kind: string; title: string; url: string; source_page_url: string;
  rights_holder: string; license_name: string; license_url: string | null; attribution_text: string;
  object_identifier: string | null; object_findspot: string | null; object_date_note: string | null; review_status: string;
}
export interface LhHotspot { id: string; label: string; x: number; y: number; summary: string | null; media: LhMedia[]; assertions: LhAssertion[] }
export interface LhScene { id: string; title: string; description: string | null; disclaimer: string; hero: LhMedia | null; hotspots: LhHotspot[] }
export interface LhExperience {
  id: string; entity_id: string; title: string; subtitle: string | null; region_label: string;
  start_year_bce: number; end_year_bce: number; status: string; scenes: LhScene[];
}

const isHttps = (u: string | null | undefined) => !!u && /^https:\/\/\S+$/.test(u);
/** Only rights-verified media with HTTPS URLs may render. */
export function displayableMedia<T extends { review_status: string; url: string; source_page_url: string }>(m: T | null | undefined): m is T {
  return !!m && m.review_status === "verified" && isHttps(m.url) && isHttps(m.source_page_url);
}
/** Only verified assertions are shown; "sourced" requires at least one linked source. */
export const visibleAssertions = (a: LhAssertion[]) => a.filter((x) => x.review_status === "verified");
export const isSourced = (a: LhAssertion) => a.sources.length > 0;
/** Experience is eligible when its own BCE range (not the entity's lifespan) overlaps the window. */
export const experienceEligible = (e: Pick<LhExperience, "start_year_bce" | "end_year_bce">, fromBce: number | null, toBce: number | null) =>
  overlapsWindow(e.start_year_bce, e.end_year_bce, fromBce, toBce);

export const publishedExperiencesQuery = (entityId: string) => queryOptions({
  queryKey: ["lh-experiences", entityId],
  queryFn: async () => {
    const { data, error } = await supabase.from("lh_experiences")
      .select("id,title,start_year_bce,end_year_bce,status").eq("entity_id", entityId).eq("status", "published");
    if (error) throw error;
    if (!import.meta.env.DEV) return data;
    const { listDraftExperiences } = await import("@/lib/living-history.functions");
    return [...data, ...(await listDraftExperiences({ data: { entityId } }))];
  },
});

/* eslint-disable @typescript-eslint/no-explicit-any */
export const LH_SELECT = `
      *, lh_scenes(*, hero:lh_media(*), lh_hotspots(*,
        lh_hotspot_media(display_order, lh_media(*)),
        lh_hotspot_assertions(lh_assertions(*, lh_assertion_sources(citation_detail, sources(*))))))`;

/** allowPending is for the editor's draft preview only; published pages always require verified media. */
export function normalizeExperience(d: any, { allowPending = false }: { allowPending?: boolean } = {}): LhExperience {
  const okMedia = (m: any) => (allowPending ? !!m && m.review_status !== "rejected" && /^https:\/\/\S+$/.test(m.url ?? "") : displayableMedia(m));
  const scenes: LhScene[] = [...(d.lh_scenes ?? [])].sort((a: any, b: any) => a.display_order - b.display_order).map((s: any) => ({
    id: s.id, title: s.title, description: s.description, disclaimer: s.reconstruction_disclaimer,
    hero: okMedia(s.hero) ? s.hero : null,
    hotspots: [...(s.lh_hotspots ?? [])].sort((a: any, b: any) => a.display_order - b.display_order).map((h: any) => ({
      id: h.id, label: h.label, x: Number(h.x_percent), y: Number(h.y_percent), summary: h.summary,
      media: [...(h.lh_hotspot_media ?? [])].sort((a: any, b: any) => a.display_order - b.display_order).map((m: any) => m.lh_media).filter(okMedia),
      assertions: visibleAssertions((h.lh_hotspot_assertions ?? []).map((ha: any) => ha.lh_assertions).filter(Boolean).map((a: any) => ({
        ...a, sources: (a.lh_assertion_sources ?? []).filter((x: any) => x.sources).map((x: any) => ({ ...x.sources, citation_detail: x.citation_detail })),
      }))),
    })),
  }));
  const { lh_scenes: _omit, ...rest } = d;
  return { ...rest, scenes };
}

/** Drafts are readable only in the editor preview (dev server); the published app sees published rows only. */
export const experienceQuery = (id: string) => queryOptions({
  queryKey: ["lh-experience", id],
  queryFn: async (): Promise<LhExperience | null> => {
    const { data, error } = await supabase.from("lh_experiences").select(LH_SELECT).eq("id", id).eq("status", "published").maybeSingle();
    if (error) throw error;
    if (data) return normalizeExperience(data);
    if (!import.meta.env.DEV) return null;
    const { getDraftExperience } = await import("@/lib/living-history.functions");
    return getDraftExperience({ data: { id } });
  },
});
