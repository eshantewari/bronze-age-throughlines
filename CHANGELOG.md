# Changelog

All notable changes to Throughlines are documented here.

## v0.1 — 2026-11-10

First stable release of the Bronze Age Explorer: a map-first, evidence-aware
atlas of Bronze Age languages, cultures, societies, populations and umbrella
terms. Read-only — there is no sign-in, editing, or AI-generated content.

### Atlas

- Map-first homepage built on Mapbox GL, loaded client-only.
- Entity markers coloured by type, evidence quality and scope, with
  zoom-aware clustering and a boundary-candidate halo.
- Movement corridors drawn only from `movement_assertions` as schematic
  curves with arrowheads sized in screen pixels, so they stay proportional
  when zooming.
- Contact bands drawn only from `relationship_assertions` in the contact
  families, with the standing disclaimer that contact does not imply
  migration.
- Relationship lines drawn only for the selected entity.
- Estimated population density backdrop from HYDE 3.2.1 modelled snapshots
  (3000, 2000 and 1000 BCE). It snaps to the nearest real snapshot, never
  interpolates, and is never attributed to an ontology entity.
- Interactive SVG atlas fallback using bundled Natural Earth coastlines and
  d3-zoom, plus a records-list toggle, for browsers where WebGL is blocked
  (for example Zero Trust isolation). It shares the same data, filters and
  selection as the Mapbox map.

### Time window and filters

- BCE time window that controls which markers, corridors and lines are
  visible.
- Search across canonical names and aliases, five entity types, evidence
  quality, provenance confidence, BCE range, and Core / Boundary /
  Supplemental scope.
- Layer toggles for entities, movements, contacts, relationships and
  population density.
- A compact sparse-to-dense density scale in the atlas controls, with the
  HYDE provenance and disclaimer behind an info tooltip.

### Entity detail

- Side drawer on desktop, full-screen view on mobile, and a shareable
  `/entity/:id` page.
- Aliases grouped by name type with contested names shown clearly, all
  linked places, movements, contacts, and relationships using forward or
  inverse labels.
- Relationship and contact entries listed in chronological order, earliest
  first, undated last — never by evidence strength.
- Full citations appear only on the shareable page, not in map popups or the
  drawer.
- Nothing is inferred: relationships and movements come only from their
  assertion tables.

### Interaction fixes

- Marker popups are dismissed on selection, and the selected marker is kept
  clear of the mobile panels.
- Selecting a marker pans at the current zoom instead of zooming out.
- Scrolling the time window does not drag the view back to the selection.
- A selection is remembered when its entity leaves the time window and
  returns to it.

### Pages

- About page in the archaeological-atlas style, with a Back to Atlas action
  and a link in the top navigation.

### Data

127 entities, 173 names, 67 places, 148 entity–place links, 140
relationship assertions across 21 relationship types, 15 movement
assertions, 44 sources, and 6 population density snapshots.
