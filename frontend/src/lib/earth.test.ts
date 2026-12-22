import { describe, expect, it } from "vitest";
import { project, subsolar, turn } from "./earth";

describe("earth", () => {
  it("puts the viewed place at the centre and its antipode behind", () => {
    const jaipur = { lng: 75.8, lat: 26.9 };
    const [x, y, z] = project(jaipur, jaipur);
    expect([x, y, z].map((n) => Math.round(n * 1e6) / 1e6 + 0)).toEqual([0, 0, 1]);
    expect(project({ lng: 75.8 - 180, lat: -26.9 }, jaipur)[2]).toBeCloseTo(-1);
    expect(project({ lng: 90, lat: 26.9 }, jaipur)[0]).toBeGreaterThan(0); // east is right
    expect(project({ lng: 75.8, lat: 40 }, jaipur)[1]).toBeGreaterThan(0); // north is up
  });

  it("follows the real sun", () => {
    expect(subsolar(new Date("2026-06-21T12:00:00Z")).lat).toBeCloseTo(23.4, 0);
    expect(subsolar(new Date("2026-12-21T12:00:00Z")).lat).toBeCloseTo(-23.4, 0);
    expect(Math.abs(subsolar(new Date("2026-04-15T12:00:00Z")).lng)).toBeLessThan(1); // equation of time is about 0
    expect(subsolar(new Date("2026-04-15T06:00:00Z")).lng).toBeCloseTo(90, 0); // morning in Greenwich, noon at 90° E
  });

  it("turns the short way across the date line", () => {
    expect(turn(170, -170)).toBe(20);
    expect(turn(-170, 170)).toBe(-20);
  });
});
