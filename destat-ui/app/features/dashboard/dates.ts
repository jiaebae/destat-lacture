import { DateTime } from "luxon";

export function dashboardDates(now = DateTime.now()) {
  const today = now.setZone("Asia/Seoul").startOf("day");
  return {
    start: today.minus({ days: 13 }).toISODate()!,
    end: today.toISODate()!,
  };
}

export function dashboardWeeks(now = DateTime.now()) {
  const thisWeek = now.setZone("Asia/Seoul").startOf("week");
  return {
    thisWeekStart: thisWeek.toISO({ includeOffset: false })!,
    thisWeekEnd: thisWeek.plus({ weeks: 1 }).toISO({ includeOffset: false })!,
    lastWeekStart: thisWeek.minus({ weeks: 1 }).toISO({ includeOffset: false })!,
    lastWeekEnd: thisWeek.toISO({ includeOffset: false })!,
  };
}
