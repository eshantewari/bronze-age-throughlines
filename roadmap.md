# v0.1 baseline (saved 2026-11-10)

Atlas, time window and filters, entity detail with shareable pages, contact
and movement layers, HYDE density backdrop, SVG fallback for restricted
browsers, About page. Recorded in CHANGELOG.md and package.json version
0.1.0.

# Current tasks
- [x] Remove desktop legend content duplicated by atlas filters; retain the path key and interpretation notes.
- [x] Hide search by default on every screen until the atlas panel is expanded.
- [x] P0: Add separate range/history modes, elapsed-time playback, scrubbing, speeds and chronology tests.
- [x] P1: Add restrained marker and assertion transitions to both maps; verify desktop, tablet and reduced motion.
- [x] P2: Smooth selection in both maps, reset default view and optional automatic focus without changing timeline or zoom on selection.
- [x] P3: Refine playback display, add keyboard controls and a dismissible first-use hint; verify desktop, tablet, mobile and reduced motion.

# Done
- [x] Make density information dark and readable on a white tooltip; verify desktop and mobile.
- [x] Add and verify an interactive local SVG map fallback, retaining the records list.
- [x] Handle blocked WebGL without crashing the atlas and verify record selection in the fallback.
- [x] Keep full citations on shareable pages only; remove atlas popup and drawer citations.
- [x] Apply the archaeological museum-gallery theme without changing atlas behavior.
- [x] Verify citations and atlas presentation on desktop and mobile.
- [x] Restore white surfaces and clearer colors outside the brown atlas and time window.
- [x] Verify the mixed theme on desktop, mobile and a shareable page.
- [x] Dismiss marker popups on selection and keep selected markers clear of mobile panels.
- [x] Verify mobile selection, switching entities and closing details.
- [x] Load late-horizon Italy seed (37_italy_500bce_extension.sql), mapping society_population_association to society_includes_population.
- [x] Verify Italy refresh acceptance checks: timeline visibility at 1000/750/500 BCE, search aliases, relationships and contacts.
- [x] Save v0.1 as a labelled release: CHANGELOG.md, version 0.1.0.
