import type { Itinerary } from "./api";
import { addDays, addMinutes } from "./format";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([;,])/g, "\\$1");
/** RFC 5545 lines are at most 75 bytes; longer ones continue after a space. */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (bytes + n > 73) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += n;
  }
  return [...out, cur].join("\r\n");
}

/** The plan as a calendar file. Times have no zone on purpose: 09:00 means 09:00 wherever the trip is. */
export function toIcs(it: Itinerary, tripId: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const at = (date: string, time: string) => `${date.replace(/-/g, "")}T${time.replace(":", "")}00`;
  const events = it.days.flatMap((d) =>
    d.items.map((i) => {
      const end = addMinutes(i.start_time, i.duration_minutes);
      const endDate = end < i.start_time ? addDays(d.date, 1) : d.date;
      return [
        "BEGIN:VEVENT",
        `UID:${i.id}-${tripId}@safarnama`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${at(d.date, i.start_time)}`,
        `DTEND:${at(endDate, end)}`,
        `SUMMARY:${esc(i.title)}`,
        `LOCATION:${esc(i.place_name)}`,
        ...(i.location ? [`GEO:${i.location.lat};${i.location.lng}`] : []),
        `DESCRIPTION:${esc([i.description, i.tip && `Tip: ${i.tip}`].filter(Boolean).join("\n"))}`,
        "END:VEVENT",
      ];
    }),
  );
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Safarnama//Trip//EN", ...events.flat(), "END:VCALENDAR", ""].map(fold).join("\r\n");
}
