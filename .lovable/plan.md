# Throughlines — Bronze Age Explorer (V0.1)

## Step 1 — Database
- Turn on Lovable Cloud, which gives the project its own new database.
- You paste or upload the schema and seed data you made with ChatGPT (SQL file is easiest).
- I load it as-is, with public read-only access, so the nine tables and five entity types stay exactly as you designed them. I won't add or invent any records.
- I'll flag any schema issues (missing links, type mismatches) before loading, rather than quietly changing them.

## Step 2 — Explorer page (`/`)
- Header: "Throughlines", "Bronze Age Explorer", and the description line.
- Left filter rail: search (names + aliases), the five entity types, evidence quality (green/yellow/red), provenance confidence (high/medium/low), BCE range, Reset.
- Results grid of entity cards: name, type, subtype, BCE range, regions (from place links), evidence badge, confidence, one-line note preview.
- On mobile the filters collapse into a sheet.

## Step 3 — Entity detail
- Desktop: side drawer. Mobile: full-screen view. Shareable `/entity/:id` page.
- Shows every field from the brief, aliases grouped by name type (contested shown clearly), and all places.
- Relationships: only rows from the relationship table, using forward or inverse labels; otherwise the specified empty-state message. Nothing is inferred.
- Umbrella terms (e.g. Sea Peoples) get a distinct, second-class treatment with a note explaining the label.

## Visual direction
Warm neutral background, a strong serif for headings with a clean sans for body, thin borders, generous space, muted evidence tones (no traffic-light look), no textures or images.

## Technical details
- TanStack route loaders + React Query; one server function fetches entities with names and places joined, filtering done client-side in a pure function (easy to move server-side later).
- Separate fetch for a single entity + relationships (subject or object), with sources.
- Components: EntityCard, EvidenceBadge, ConfidenceLabel, EntityTypeBadge, AliasList, PlaceList, RelationshipList, EntityDetail.
- Tests for the filter function and relationship label direction.
- No auth, editing, map, AI, or timeline.
