import { expect, it } from "vitest";
import type { Itinerary } from "./api";
import { toIcs } from "./ics";

it("writes one event per stop, escaped, folded and across midnight", () => {
  const item = { id: "a", title: "Dinner; late, long", place_name: "Café", start_time: "23:00", duration_minutes: 120, description: "é".repeat(80), tip: "Book\nahead", location: { lat: 1, lng: 2 } };
  const ics = toIcs({ days: [{ date: "2027-02-28", items: [item] }] } as unknown as Itinerary, "t1", new Date("2027-01-01T00:00:00Z"));
  expect(ics).toContain("SUMMARY:Dinner\\; late\\, long");
  expect(ics).toContain("DTSTART:20270228T230000\r\nDTEND:20270301T010000");
  expect(ics).toContain("DTSTAMP:20270101T000000Z");
  expect(ics.replace(/\r\n /g, "")).toContain("Tip: Book\\nahead");
  for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});
