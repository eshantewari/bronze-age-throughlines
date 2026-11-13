import { describe, expect, it } from "vitest";
import { displayableMedia, experienceEligible, isSourced, visibleAssertions, type LhAssertion } from "./living-history";

const m = { review_status: "verified", url: "https://a.org/x.jpg", source_page_url: "https://a.org/x" };
describe("living history rules", () => {
  it("renders only verified https media", () => {
    expect(displayableMedia(m)).toBe(true);
    expect(displayableMedia({ ...m, review_status: "pending" })).toBe(false);
    expect(displayableMedia({ ...m, url: "http://a.org/x.jpg" })).toBe(false);
  });
  it("uses the experience range, not the entity lifespan", () => {
    const pilot = { start_year_bce: 2450, end_year_bce: 2350 };
    expect(experienceEligible(pilot, 2400, 2400)).toBe(true);
    expect(experienceEligible(pilot, 2000, 1800)).toBe(false);
  });
  it("never treats an assertion without sources as sourced, and hides unverified ones", () => {
    const a = { review_status: "verified", sources: [] } as unknown as LhAssertion;
    expect(isSourced(a)).toBe(false);
    expect(visibleAssertions([a, { ...a, review_status: "pending" }])).toHaveLength(1);
  });
});
