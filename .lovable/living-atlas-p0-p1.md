# Living Atlas — P0 and P1

## Complete
- Separate Explore Range and Play History modes; saved range survives switching.
- Positive BCE cursor runs 3300 → 500 in 60 seconds at 1×; pause, restart, 0.5×/1×/2×/4×, scrubbing and progress.
- Elapsed-time animation-frame clock; hidden tabs pause; reduced-motion preferences stop active playback on change and suppress fades. Playback remains available on explicit request.
- Shared stored chronology rules for entities and assertion layers; partial dates match only their known date. No invented dates or historical events.
- Retained Mapbox markers with 350ms fades and subtle scale-in; shared opacity transitions for schematic assertion paths in both maps.
- Fallback SVG atlas and record-list support remain available; stable map instance and selection restoration verified.

## Files
- `src/lib/history-playback.ts`, `src/hooks/use-history-playback.ts`: timeline clock and interaction state.
- `src/components/explorer/HistoryTimeline.tsx`, `AtlasControls.tsx`, `src/routes/index.tsx`: playback controls and shared filtering.
- `src/lib/entities.ts`: pure chronological helpers.
- `src/hooks/use-atlas-presence.ts`, `AtlasMap.tsx`, `SvgAtlasMap.tsx`: stable membership and transition rendering.
- `src/styles.css`: reduced-motion styling; `AGENTS.md`, `roadmap.md`: implementation rules and scope.
- Adjacent clock, interaction, chronology and presence tests.

## Validation
- Unit tests cover BCE boundaries, pre-3300/post-500 lifespans, incomplete dates, filters, speeds, elapsed timing, stop, scrub, restart, mode changes, hidden tabs and fades.
- Browser checks: desktop, tablet and mobile; both regular and WebGL-disabled maps; pause/restart/speed/scrub, automatic stop, Mitanni chronology, detail restoration, stable map instance and reduced motion. No page errors observed.
- No database/schema changes or historical data edits.

## Limitations and deferred work
- Clusters update discretely for correctness instead of performing smooth regrouping.
- Paths fade; no travel-like progressive reveals are used for schematic routes.
- Browser checks are simulated desktop/tablet/mobile sizes, not physical device tests.
- P2 camera controls and P3 polish, shortcuts and first-use hint are intentionally deferred.