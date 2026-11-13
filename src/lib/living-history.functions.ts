import { createServerFn } from "@tanstack/react-start";
import { LH_SELECT, normalizeExperience } from "@/lib/living-history";

// Editor-preview only: the dev server can read draft experiences; production builds never can.
const previewOnly = () => import.meta.env.DEV;

export const getDraftExperience = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => ({ id: String(d.id).slice(0, 100) }))
  .handler(async ({ data }) => {
    if (!previewOnly()) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("lh_experiences").select(LH_SELECT).eq("id", data.id).maybeSingle();
    if (error) throw new Error(error.message);
    return row ? normalizeExperience(row, { allowPending: true }) : null;
  });

export const listDraftExperiences = createServerFn({ method: "GET" })
  .inputValidator((d: { entityId: string }) => ({ entityId: String(d.entityId).slice(0, 100) }))
  .handler(async ({ data }) => {
    if (!previewOnly()) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.from("lh_experiences")
      .select("id,title,start_year_bce,end_year_bce,status").eq("entity_id", data.entityId).neq("status", "published");
    if (error) throw new Error(error.message);
    return rows;
  });
