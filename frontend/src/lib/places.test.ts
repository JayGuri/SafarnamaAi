import { describe, expect, it } from "vitest";
import { CITIES, findCity, suggestCities } from "./places";

describe("places", () => {
  it("has a valid coordinate for every city, and no duplicates", () => {
    expect(CITIES.every((c) => Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180 && c.lat && c.lng)).toBe(true);
    expect(new Set(CITIES.map((c) => c.name)).size).toBe(CITIES.length);
  });

  it("finds a typed place however it is written, but not a namesake elsewhere", () => {
    expect(findCity(" jaipur ")?.name).toBe("Jaipur");
    expect(findCity("Bombay, India")?.name).toBe("Mumbai");
    expect(findCity("Tromso")?.country).toBe("Norway");
    expect(findCity("Paris, Texas")).toBeUndefined();
  });

  it("suggests by name, old name and country", () => {
    expect(suggestCities("jai").map((c) => c.name)).toEqual(["Jaipur", "Jaisalmer"]);
    expect(suggestCities("bomb")[0].name).toBe("Mumbai");
    expect(suggestCities("japan")).toHaveLength(5);
    expect(suggestCities("")).toEqual([]);
  });
});
