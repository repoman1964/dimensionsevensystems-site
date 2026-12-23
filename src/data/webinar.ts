/**
 * Weekly webinar schedule. Change the day, time or start date here and the
 * homepage button and the sign-up page both follow.
 */
export const webinar = {
  title: "Getting audit-ready for TEFA in 2027",
  /** First session, as YYYY-MM-DD in Central time. Later sessions repeat every `everyDays` days. */
  firstDate: "2027-01-12",
  /** One-off sessions outside the weekly pattern, as YYYY-MM-DD in Central time (same start time). */
  extraDates: ["2027-01-07"] as string[],
  everyDays: 7,
  /** Start time in Central time, 24-hour clock. */
  hour: 12,
  minute: 0,
  /** How long the Meet runs (talk plus questions); the date moves to next week after this. */
  durationMinutes: 60,
  timeZone: "America/Chicago",
  timeZoneLabel: "Central",
  /** Shown before the page works out the exact date, e.g. "Tuesdays at noon Central". */
  everyLabel: "Tuesdays at noon",
} as const;

/** Offset of `timeZone` from UTC, in minutes, at the given instant. */
function offsetMinutes(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUTC - instant.getTime()) / 60000);
}

/** The instant a session starts, for a calendar date in the webinar's time zone. */
function sessionStart(year: number, monthIndex: number, day: number): Date {
  const naive = Date.UTC(year, monthIndex, day, webinar.hour, webinar.minute);
  let start = new Date(naive - offsetMinutes(new Date(naive), webinar.timeZone) * 60000);
  // Second pass settles the offset on days the clocks change.
  start = new Date(naive - offsetMinutes(start, webinar.timeZone) * 60000);
  return start;
}

/** The next `count` sessions that haven't ended yet. */
export function upcomingSessions(now: Date = new Date(), count = 1): Date[] {
  const notOver = (start: Date) => start.getTime() + webinar.durationMinutes * 60000 > now.getTime();
  const at = (ymd: string) => {
    const [y, m, d] = ymd.split("-").map(Number);
    return (i = 0) => sessionStart(y, m - 1, d + i * webinar.everyDays);
  };
  const sessions = webinar.extraDates.map((ymd) => at(ymd)()).filter(notOver);
  const weekly = at(webinar.firstDate);
  for (let i = 0, found = 0; found < count && i < 600; i++) {
    const start = weekly(i);
    if (notOver(start)) {
      sessions.push(start);
      found++;
    }
  }
  return sessions.sort((a, b) => a.getTime() - b.getTime()).slice(0, count);
}

/** "Tue, Jan 12 at 12 PM Central" */
export function formatSession(start: Date): string {
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: webinar.timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(start);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: webinar.timeZone,
    hour: "numeric",
    minute: webinar.minute ? "2-digit" : undefined,
  }).format(start);
  return `${day} at ${time} ${webinar.timeZoneLabel}`;
}
