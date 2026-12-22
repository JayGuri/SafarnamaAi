import { describe, expect, it } from "vitest";
import { estimateTrip, verdict, type EstimateInput } from "./estimate";

const mumbai = { name: "Mumbai", country: "India", lat: 19.08, lng: 72.88 };
const goa = { name: "Goa", country: "India", lat: 15.49, lng: 73.83 };
const lanka = { name: "Sri Lanka", country: "Sri Lanka", lat: 6.94, lng: 80.37 };
const zurich = { name: "Zurich", country: "Switzerland", lat: 47.38, lng: 8.54 };
const base: EstimateInput = { from: mumbai, to: lanka, days: 6, people: 4, tier: "comfort", group: "friends", currency: "INR" };
const mid = (o: Partial<EstimateInput> = {}) => estimateTrip({ ...base, ...o })!.mid;

describe("estimateTrip", () => {
  it("is in a believable range for trips people know", () => {
    expect(mid()).toBeGreaterThan(35_000);
    expect(mid()).toBeLessThan(65_000);
    expect(mid({ to: goa, days: 4, tier: "budget" })).toBeGreaterThan(5_000);
    expect(mid({ to: goa, days: 4, tier: "budget" })).toBeLessThan(14_000);
    expect(mid({ to: zurich })).toBeGreaterThan(150_000);
  });

  it("moves the right way with style, length, company, pace and season", () => {
    expect(mid({ tier: "budget" })).toBeLessThan(mid());
    expect(mid({ tier: "luxury" })).toBeGreaterThan(mid() * 1.8);
    expect(mid({ days: 10 })).toBeGreaterThan(mid());
    expect(mid({ people: 1, group: "solo" })).toBeGreaterThan(mid()); // nobody to share the room
    expect(mid({ pace: "packed" })).toBeGreaterThan(mid({ pace: "relaxed" }));
    expect(mid({ start: "2026-12-24" })).toBeGreaterThan(mid({ start: "2027-02-10" }));
  });

  it("converts currency, handles a day trip at home and refuses what it can't price", () => {
    expect(mid() / mid({ currency: "USD" })).toBeCloseTo(90, -1);
    expect(estimateTrip({ ...base, to: mumbai, days: 1 })!.parts).toMatchObject({ travel: 0, stay: 0 });
    expect(estimateTrip({ ...base, currency: "XYZ" })).toBeNull();
    expect(estimateTrip({ ...base, days: 0 })).toBeNull();
  });

  it("judges a budget against the range", () => {
    const e = estimateTrip(base)!;
    expect(verdict(e.low * 0.6, e)).toBe("short");
    expect(verdict(e.mid, e)).toBe("fits");
    expect(verdict(e.high * 2, e)).toBe("roomy");
  });
});
