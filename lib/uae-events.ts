import { addDays } from "@/lib/gbp-posts-types"

/**
 * UAE occasions that social posts can lean on. Fixed-date events repeat every year; the lunar ones (Ramadan, Eids,
 * Islamic New Year) come from a table for the years we plan for, and are approximate: the real dates depend on the
 * moon sighting, so posts must never state an exact day for them.
 */

export type UaeEvent = {
  name: string
  start: string
  end: string
  /** how to use it in a post */
  angle: string
  /** "day": a few days around one date. "window": a long season, mentioned in some weeks, not every one. */
  span: "day" | "window"
  /** days before `start` that already count as "the week of" the event (pre-Ramadan moving rush, etc.) */
  lead: number
  /** true for dates that depend on the moon or are only roughly known */
  approximate: boolean
}

type Template = Omit<UaeEvent, "start" | "end">

const LUNAR: Record<number, { ramadan: [string, string]; fitr: [string, string]; adha: [string, string]; newYear: [string, string] }> = {
  2025: { ramadan: ["2025-03-01", "2025-03-29"], fitr: ["2025-03-30", "2025-04-01"], adha: ["2025-06-06", "2025-06-09"], newYear: ["2025-06-26", "2025-06-27"] },
  2026: { ramadan: ["2026-02-18", "2026-03-19"], fitr: ["2026-03-20", "2026-03-22"], adha: ["2026-05-26", "2026-05-29"], newYear: ["2026-06-16", "2026-06-17"] },
  2027: { ramadan: ["2027-02-08", "2027-03-09"], fitr: ["2027-03-10", "2027-03-12"], adha: ["2027-05-16", "2027-05-19"], newYear: ["2027-06-06", "2027-06-07"] },
  2028: { ramadan: ["2028-01-28", "2028-02-25"], fitr: ["2028-02-26", "2028-02-28"], adha: ["2028-05-04", "2028-05-07"], newYear: ["2028-05-25", "2028-05-26"] },
}

const RAMADAN: Template = {
  name: "Ramadan",
  angle: "Community and respect. Warm, calm tone, no hard selling. In the weeks before it, families move to settle in before the month starts.",
  span: "window",
  lead: 14,
  approximate: true,
}
const EID_FITR: Template = { name: "Eid Al Fitr", angle: "Celebration and a fresh start: a new home for the new season, family visits, a clutter-free home for guests.", span: "day", lead: 5, approximate: true }
const EID_ADHA: Template = { name: "Eid Al Adha", angle: "Family gatherings and getting the home ready for them; moving before or after the holiday break.", span: "day", lead: 5, approximate: true }
const NEW_YEAR: Template = { name: "Islamic New Year", angle: "New beginnings: organise your space, start the new year in a better-arranged home.", span: "day", lead: 3, approximate: true }

/** Every event that can touch a window of years, in start order. */
function eventsOfYear(year: number): UaeEvent[] {
  const list: UaeEvent[] = [
    {
      name: "UAE National Day",
      start: `${year}-12-02`,
      end: `${year}-12-03`,
      angle: "Patriotic and proud: celebrate the UAE and the community. A short thank-you or a special-offer angle is fine; keep it respectful, no jokes.",
      span: "day",
      lead: 3,
      approximate: false,
    },
    {
      name: "Abu Dhabi Grand Prix week",
      start: `${year}-11-28`,
      end: `${year}-12-07`,
      angle: "City buzz, visitors and road closures: plan moves and deliveries around the traffic.",
      span: "window",
      lead: 0,
      approximate: true,
    },
    {
      name: "Dubai Shopping Festival",
      start: `${year}-12-15`,
      end: `${year + 1}-01-29`,
      angle: "Deals and furniture-buying season: delivery and moving help for the new purchases.",
      span: "window",
      lead: 0,
      approximate: true,
    },
    {
      name: "Back to School",
      start: `${year}-08-15`,
      end: `${year}-09-05`,
      angle: "Families move and settle in before the school term starts.",
      span: "window",
      lead: 7,
      approximate: true,
    },
    {
      name: "Summer exodus",
      start: `${year}-06-01`,
      end: `${year}-08-31`,
      angle: "Peak moving season: many residents travel, leases turn over, storage and pickup demand rises. Book early, protect belongings from the heat.",
      span: "window",
      lead: 0,
      approximate: false,
    },
  ]
  const lunar = LUNAR[year]
  if (lunar) {
    list.push(
      { ...RAMADAN, start: lunar.ramadan[0], end: lunar.ramadan[1] },
      { ...EID_FITR, start: lunar.fitr[0], end: lunar.fitr[1] },
      { ...EID_ADHA, start: lunar.adha[0], end: lunar.adha[1] },
      { ...NEW_YEAR, start: lunar.newYear[0], end: lunar.newYear[1] }
    )
  }
  return list
}

/** The events that touch [from, to] (YYYY-MM-DD, inclusive), counting each one's lead-in days. */
export function uaeEventsBetween(from: string, to: string): UaeEvent[] {
  const startYear = Number(from.slice(0, 4)) - 1 // the Shopping Festival that began last December still runs in January
  const endYear = Number(to.slice(0, 4))
  const found: UaeEvent[] = []
  for (let y = startYear; y <= endYear; y++) {
    for (const e of eventsOfYear(y)) if (addDays(e.start, -e.lead) <= to && e.end >= from) found.push(e)
  }
  return found.sort((a, b) => a.start.localeCompare(b.start))
}

/** One line per event for the prompt. */
export function describeEvents(events: UaeEvent[]) {
  if (!events.length) return "None in this period."
  return events
    .map((e) => `- ${e.name}: ${e.start === e.end ? e.start : `${e.start} to ${e.end}`}${e.approximate ? " (approximate; never state an exact date)" : ""}. ${e.angle}`)
    .join("\n")
}

/** A short event (National Day, an Eid...) that falls exactly on this day: a post that goes out that day should mention it. */
export function eventOnDay(events: UaeEvent[], day: string): UaeEvent | null {
  return events.find((e) => e.span === "day" && e.start <= day && day <= e.end) ?? null
}

/**
 * The event a week's first post should mention, or null. Short events win over long seasons; a long season is only
 * picked in every other week so it does not take over the whole calendar.
 */
export function occasionForWeek(events: UaeEvent[], weekSunday: string, weekIndex: number): UaeEvent | null {
  const weekEnd = addDays(weekSunday, 6)
  const active = events.filter((e) => addDays(e.start, -e.lead) <= weekEnd && e.end >= weekSunday)
  return active.find((e) => e.span === "day") ?? (weekIndex % 2 === 0 ? (active.find((e) => e.span === "window") ?? null) : null)
}
