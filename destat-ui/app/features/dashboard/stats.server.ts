import { getDatabase } from "~/postgres/db.server";
import { dashboardDates, dashboardWeeks } from "./dates";

export async function readDashboard(weeks = dashboardWeeks()) {
  const sql = getDatabase();
  const { start, end } = dashboardDates();
  const [visitors, surveys, daily] = await Promise.all([
    sql`select coalesce(sum(count),0)::text as total,
      coalesce(sum(count) filter (where day_start >= ${weeks.thisWeekStart}::timestamp and day_start < ${weeks.thisWeekEnd}::timestamp),0)::text as this_week,
      coalesce(sum(count) filter (where day_start >= ${weeks.lastWeekStart}::timestamp and day_start < ${weeks.lastWeekEnd}::timestamp),0)::text as last_week
      from daily_visitor`,
    sql`select count(*) filter (where not finish)::text as live, count(*) filter (where finish)::text as archived from survey`,
    sql`with days as (
      select generate_series(${start}::date, ${end}::date, interval '1 day')::date as day
    ) select to_char(d.day,'YYYY-MM-DD') as date, coalesce(v.count,0)::text as visits,
      l.count::text as live, a.count::text as archived
    from days d left join daily_visitor v on v.day_start=d.day
    left join daily_live_survey l on l.day_start=d.day
    left join daily_archived_survey a on a.day_start=d.day order by d.day`,
  ]);
  return {
    totalVisitors: visitors[0].total as string,
    thisWeekVisitors: visitors[0].this_week as string,
    lastWeekVisitors: visitors[0].last_week as string,
    liveSurveys: surveys[0].live as string,
    archivedSurveys: surveys[0].archived as string,
    visits: daily.map(row => ({ date: String(row.date), data: Number(row.visits) })),
    live: daily.map(row => ({ date: String(row.date), data: row.live === null ? null : Number(row.live) })),
    archived: daily.map(row => ({ date: String(row.date), data: row.archived === null ? null : Number(row.archived) })),
  };
}

export async function recordVisit(requestId: string) {
  const sql = getDatabase();
  const { end: day } = dashboardDates();
  // Both writes commit together; retries of the same navigation count only once.
  return sql.begin(async transaction => {
    const inserted = await transaction`
      insert into daily_visit_event(request_id,day_start)
      values (${requestId}::uuid, ${day}::timestamp)
      on conflict (request_id) do nothing returning request_id`;
    if (!inserted.length) return false;
    await transaction`select public.increment_daily_visitor(${day}::timestamp)`;
    return true;
  });
}
