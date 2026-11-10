import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTERS,
  filterEntities,
  activeAtYear,
  filterEntitiesAtYear,
  nearestDensitySnapshot,
  relationshipLabel,
  type DensitySnapshot,
  type Entity,
} from "./entities";

const base = (o: Partial<Entity>): Entity => ({
  id: "X",
  canonical_name: "X",
  entity_type: "language",
  subtype: null,
  attestation_status: null,
  start_year_bce: null,
  end_year_bce: null,
  scope_status: null,
  entity_evidence_quality: null,
  provenance_confidence: null,
  notes: null,
  names: [],
  places: [],
  ...o,
});

const linearA = base({
  id: "L015",
  canonical_name: "Language represented by Linear A",
  start_year_bce: 1800,
  end_year_bce: 1450,
  entity_evidence_quality: "yellow",
  provenance_confidence: "low",
  names: [
    {
      id: 1,
      name: "Minoan language",
      name_type: "contested_label",
      is_preferred: false,
      notes: null,
    },
  ],
});
const sea = base({
  id: "U001",
  canonical_name: "Sea Peoples",
  entity_type: "umbrella_term",
  start_year_bce: 1300,
  end_year_bce: 1100,
  entity_evidence_quality: "yellow",
  provenance_confidence: "low",
});
const yamnaya = base({
  id: "A001",
  canonical_name: "Yamnaya",
  entity_type: "archaeological_culture",
  start_year_bce: 3300,
  end_year_bce: 2600,
  entity_evidence_quality: "green",
  provenance_confidence: "high",
});
const all = [linearA, sea, yamnaya];

describe("single-year chronology", () => {
  it("includes stored start and end boundaries, but not adjacent years", () => {
    expect(activeAtYear(3300, 2600, 3300)).toBe(true);
    expect(activeAtYear(3300, 2600, 2600)).toBe(true);
    expect(activeAtYear(3300, 2600, 3301)).toBe(false);
    expect(activeAtYear(3300, 2600, 2599)).toBe(false);
  });
  it("retains entities beginning before 3300 and ending after 500 BCE", () => {
    expect(activeAtYear(14000, 300, 3300)).toBe(true);
    expect(activeAtYear(14000, 300, 500)).toBe(true);
  });
  it("never extends missing or undated chronology", () => {
    expect(activeAtYear(null, null, 1500)).toBe(false);
    expect(activeAtYear(1500, null, 1500)).toBe(true);
    expect(activeAtYear(1500, null, 1499)).toBe(false);
    expect(activeAtYear(null, 1500, 1501)).toBe(false);
    expect(activeAtYear(500, 3300, 1900)).toBe(false);
  });
  it("keeps search, kind, evidence and scope filters in history mode", () => {
    const entity = base({ ...yamnaya, scope_status: "core" });
    const filters = { ...EMPTY_FILTERS, search: "Yamnaya", types: ["archaeological_culture" as const], evidence: ["green" as const], scope: ["core" as const] };
    expect(filterEntitiesAtYear([entity, sea], filters, 3000).map(e => e.id)).toEqual(["A001"]);
    expect(filterEntitiesAtYear([entity], filters, 2500)).toEqual([]);
    expect(filterEntitiesAtYear([entity], { ...filters, evidence: ["red"] }, 3000)).toEqual([]);
  });
});

describe("filterEntities", () => {
  it("search matches aliases", () => {
    expect(filterEntities(all, { ...EMPTY_FILTERS, search: "minoan" }).map((e) => e.id)).toEqual([
      "L015",
    ]);
  });
  it("filters by entity type", () => {
    expect(
      filterEntities(all, { ...EMPTY_FILTERS, types: ["umbrella_term"] }).map((e) => e.id),
    ).toEqual(["U001"]);
  });
  it("filters by evidence and confidence independently", () => {
    expect(filterEntities(all, { ...EMPTY_FILTERS, evidence: ["green"] }).map((e) => e.id)).toEqual(
      ["A001"],
    );
    expect(filterEntities(all, { ...EMPTY_FILTERS, confidence: ["low"] }).map((e) => e.id)).toEqual(
      ["L015", "U001"],
    );
  });
  it("filters by core/boundary scope", () => {
    const scoped = [
      base({ id: "A001", scope_status: "core" }),
      base({ id: "P101", scope_status: "boundary" }),
    ];
    expect(
      filterEntities(scoped, { ...EMPTY_FILTERS, scope: ["boundary"] }).map((e) => e.id),
    ).toEqual(["P101"]);
    expect(filterEntities(scoped, { ...EMPTY_FILTERS, scope: ["core"] }).map((e) => e.id)).toEqual([
      "A001",
    ]);
  });
  it("BCE range keeps overlapping entities", () => {
    expect(
      filterEntities(all, { ...EMPTY_FILTERS, fromBce: 1500, toBce: 1200 }).map((e) => e.id),
    ).toEqual(["L015", "U001"]);
  });
  it("removes the selected Mitanni when moving before its 1600 BCE start", () => {
    const mitanni = base({ id: "S010", start_year_bce: 1600, end_year_bce: 1260 });
    expect(filterEntities([mitanni], { ...EMPTY_FILTERS, fromBce: 3300, toBce: 1600 }).map(e => e.id)).toEqual(["S010"]);
    expect(filterEntities([mitanni], { ...EMPTY_FILTERS, fromBce: 3300, toBce: 2950 }).map(e => e.id)).toEqual([]);
  });
});

describe("relationshipLabel", () => {
  const t = { display_name: "Descended from", inverse_display_name: "Ancestor of" };
  it("uses display_name when the entity is the subject", () => {
    expect(relationshipLabel(t, true)).toBe("Descended from");
  });
  it("uses inverse_display_name when the entity is the object", () => {
    expect(relationshipLabel(t, false)).toBe("Ancestor of");
  });
});

import { CONTACT_FAMILY_SET, overlapsWindow as ow, sortByChronology } from "./entities";
describe("contact families", () => {
  it("recognizes the six contact families and rejects others", () => {
    expect(CONTACT_FAMILY_SET.has("trade_exchange")).toBe(true);
    expect(CONTACT_FAMILY_SET.has("military_contact")).toBe(true);
    expect(CONTACT_FAMILY_SET.has("technological_exchange")).toBe(true);
    expect(CONTACT_FAMILY_SET.has("descent")).toBe(false);
    expect(CONTACT_FAMILY_SET.size).toBe(6);
  });
});
describe("movement timeline window", () => {
  it("Yamnaya 3300–2500 shows at 3000 but not 2000", () => {
    expect(ow(3300, 2500, 3000, 3000)).toBe(true);
    expect(ow(3300, 2500, 2000, 2000)).toBe(false);
  });
  it("Amorite 2200–1900 shows at 2000 but not 3000", () => {
    expect(ow(2200, 1900, 2000, 2000)).toBe(true);
    expect(ow(2200, 1900, 3000, 3000)).toBe(false);
  });
});

describe("sortByChronology", () => {
  const rel = (id: string, start: number | null, end: number | null) => ({
    id,
    start_year_bce: start,
    end_year_bce: end,
  });
  const sea = rel("U001", 1300, 1100);
  const yamnaya = rel("A001", 3300, 2600);
  const amorite = rel("A004", 2200, 1900);
  const undated = rel("L015", null, null);

  it("lists the earliest relationship first", () => {
    expect(sortByChronology([sea, yamnaya, amorite]).map((r) => r.id)).toEqual([
      "A001",
      "A004",
      "U001",
    ]);
  });
  it("puts undated relationships last", () => {
    expect(sortByChronology([undated, sea, yamnaya]).map((r) => r.id)).toEqual([
      "A001",
      "U001",
      "L015",
    ]);
  });
  it("orders by end year when the start year is missing", () => {
    expect(sortByChronology([sea, rel("P101", null, 800)]).map((r) => r.id)).toEqual([
      "U001",
      "P101",
    ]);
  });
  it("does not mutate the input", () => {
    const input = [sea, yamnaya];
    sortByChronology(input);
    expect(input.map((r) => r.id)).toEqual(["U001", "A001"]);
  });
});

describe("nearestDensitySnapshot", () => {
  const snap = (year_bce: number): DensitySnapshot => ({
    id: year_bce,
    year_bce,
    source_dataset: "HYDE 3.2.1",
    asset_url: `/density/population_density_${year_bce}bce.geojson`,
  });
  const snaps = [snap(3000), snap(2000), snap(1000)];

  it("returns null when no snapshots are available", () => {
    expect(nearestDensitySnapshot([], 3300, 500)).toBeNull();
  });
  it("picks the snapshot nearest the window midpoint", () => {
    // Full range midpoint 1900 -> 2000 BCE snapshot.
    expect(nearestDensitySnapshot(snaps, 3300, 500)?.year_bce).toBe(2000);
    // Late window midpoint 1200 -> 1000 BCE snapshot.
    expect(nearestDensitySnapshot(snaps, 1300, 1100)?.year_bce).toBe(1000);
    // Early window midpoint 2800 -> 3000 BCE snapshot.
    expect(nearestDensitySnapshot(snaps, 3000, 2600)?.year_bce).toBe(3000);
  });
  it("uses the full timeline bounds when the window is open", () => {
    expect(nearestDensitySnapshot(snaps, null, null)?.year_bce).toBe(2000);
  });
});
