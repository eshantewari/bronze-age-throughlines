# Living Atlas — P2 and P3

## Complete
- Smooth selection panning in both map renderers, preserving current zoom and avoiding repeat focus during timeline changes.
- Reset atlas view and a persistent automatic-focus toggle; neither changes the historical year or saved range.
- Prominent BCE display, compact speed selector, earlier/later controls, playback status and restrained active border styling.
- Space toggles playback; arrows step 25 years with BCE direction and boundary clamping; Escape exits history before dismissing selection. Inputs, focused controls and dialogs retain their normal keys.
- Dismissible first-use hint with optional browser persistence.
- Existing brown floating panels and light map remain unchanged; no database or historical data changes.

## Technical changes
- Shared camera bounds and command helpers in `src/lib/atlas-camera.ts`.
- Camera preference and keyboard hooks; `CameraControls` and `HistoryHint` components.
- Existing atlas route, Mapbox map, SVG map and history timeline extended in place.
- SVG camera smoothing uses d3-transition; reduced motion makes selection and reset immediate.

## Validation
- 48 tests passed, including camera eligibility, reset extent, shortcuts, BCE stepping, chronology and existing regressions.
- Browser checks: desktop 1280×1800, tablet 781×719, mobile 393×852; regular map and WebGL-disabled fallback.
- Real Mitanni selection verified in both renderers: selection preserves zoom, reset preserves year, disabled focus leaves camera unchanged.
- Play/pause, keyboard stepping, hint dismissal and returning to range verified; reduced-motion fallback verified. No page errors observed.

## Limitations
- Tests use simulated screen sizes, not physical iPad or Zscaler hardware.
- Default extent fitting respects each renderer's existing zoom limits; very narrow map space cannot guarantee the entire extent fits.
- Browser storage restrictions disable persistence without disabling controls.