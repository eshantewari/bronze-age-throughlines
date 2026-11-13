<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Entity data access and filtering live in src/lib/entities.ts; filtering is a pure function so it can move server-side later.
- The homepage is a map-first atlas (Mapbox GL, loaded client-only via lazy import); places.map_lat/map_lon are visualization anchors only, never borders.
- Catch unsupported WebGL, map-construction failures and context loss locally; provide a client-only SVG atlas using bundled Natural Earth coastlines and d3-zoom, plus a records-list toggle, sharing atlas data, filters and selection so restricted browsers need neither WebGL nor external tiles.
- Relationships are shown only from relationship_assertions; never derive them from other fields.
- Movements render only from movement_assertions (schematic curves between place anchors, filtered by timeline overlap); relationship lines are drawn only for the selected entity.

- Mapbox paint colors resolve semantic OKLCH tokens from src/styles.css to RGB in the browser, keeping the basemap and overlays in the shared theme.
- Scope floating atlas control, timeline and legend surface tokens through `.atlas-panel`, independently of global UI and basemap tokens, so panel theme changes do not recolor the map or entity pages.
- EntityDetail explicitly enables citation rendering on shareable pages; atlas surfaces omit it so sources remain available without map clutter.
- Pan selected map entities at the current zoom using measured control and drawer insets, and dismiss marker previews on selection, so overlays cannot hide the selected anchor or reset the user's scale. Pan only when the selection changes — never on timeline or filter updates, so exploring other eras/regions doesn't drag the view back.
- Size movement arrowheads in projected screen pixels and refresh on zoom/resize, so they stay proportional to pixel-based corridor strokes.
- Keep atlas selection intent in the URL and derive its active visibility through the pure atlas-selection helper, so timeline changes temporarily hide details without forgetting the selection; explicit dismissal clears the intent.
- The population-density backdrop is a model-based HYDE layer below every other map layer: it snaps to the nearest real snapshot year (never interpolates), is never filtered by selection, and is never attributed to an ontology entity.
- Both map renderers use the shared density-scale module for population-to-dot scaling so presentation changes remain consistent without altering source estimates.
- History playback uses an elapsed-time animation-frame clock separate from saved range filters; shared BCE overlap rules retain incomplete spans only at their recorded date, avoiding invented lifespans.
- Animate atlas membership changes through shared presence state and retained Mapbox markers, not map reconstruction; assertion paths use opacity fades rather than geographically misleading travel animation.
- Camera controls share default bounds and focus eligibility; explicit reset changes only the camera, disabled focus never replays a selection, and reduced motion uses immediate camera changes in both renderers.
- Playback shortcuts use the shared playback state and yield to editable fields, focused controls and open dialogs; the first-use hint and focus preference use optional browser storage after hydration.
- Living History reads only published lh_* rows (RLS on lh_experiences enforces it) and renders only verified HTTPS media and verified assertions via src/lib/living-history.ts, so unreviewed content never reaches visitors; only the dev-server draft preview may show pending (never rejected) media, labelled as pending.
- Atlas range, layers, playback and camera persist across SPA navigation through the in-memory src/lib/atlas-snapshot.ts store, because that state is not in the URL.
