import { useEffect } from "react";
import { useRevalidator } from "react-router";
import type { Route } from "./+types/dashboard";
import { readDashboard } from "../stats.server";
import TrendCard from "../components/trend-card";
import { TrendChart } from "../components/trend-chart";
import { DateTime } from "luxon";
import { dashboardWeeks } from "../dates";

export async function loader() {
  // 한국 시간, 월요일 시작. 종료 시각은 다음 주 시작이며 조회에서 제외합니다.
  const weeks = dashboardWeeks(DateTime.now());
  try {
    return { stats: await readDashboard(weeks), error: null };
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
            .replace(/[^a-zA-Z0-9_]/g, "")
            .slice(0, 40)
        : "UNKNOWN";
    console.error("Dashboard query failed:", code);
    return {
      stats: null,
      error: `통계를 불러오지 못했습니다. DB 연결과 마이그레이션 상태를 확인해 주세요. (${code})`,
    };
  }
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { stats, error } = loaderData;
  const revalidator = useRevalidator();
  useEffect(() => {
    const refresh = () => {
      void revalidator.revalidate();
    };
    window.addEventListener("destat:visit-recorded", refresh);
    const timer = window.setInterval(refresh, 30000);
    // Also covers a visit that finished before this component mounted.
    const initial = window.setTimeout(refresh, 1000);
    return () => {
      window.removeEventListener("destat:visit-recorded", refresh);
      window.clearInterval(timer);
      window.clearTimeout(initial);
    };
  }, [revalidator.revalidate]);

  const format = (value: string) => BigInt(value).toLocaleString("ko-KR");
  const previous = BigInt(stats?.lastWeekVisitors ?? "0");
  const current = BigInt(stats?.thisWeekVisitors ?? "0");
  const change = previous === 0n
    ? (current === 0n ? "0%" : "—")
    : `${current >= previous ? "+" : ""}${(Number((current - previous) * 1000n / previous) / 10).toFixed(1)}%`;
  const period = stats ? `${stats.visits[0]?.date} – ${stats.visits.at(-1)?.date}` : "";
  return (
    <section aria-label="Dashboard" className="mx-auto mt-10 flex w-full max-w-6xl flex-col gap-5 pb-12">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-600">{error}</p>}
      {stats && <>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <TrendCard title="Total Visitors" value={format(stats.totalVisitors)} trendValue={change}
            trendMessage={current > previous ? "Trending up" : current < previous ? "Trending down" : "No change"}
            periodMessage="This week vs last week" />
          <TrendCard title="Live Surveys" value={format(stats.liveSurveys)} trendValue=""
            trendMessage="Currently active" periodMessage="All time" />
          <TrendCard title="Archived Surveys" value={format(stats.archivedSurveys)} trendValue=""
            trendMessage="Completed surveys" periodMessage="All time" />
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <TrendChart title="Live Surveys" description="Daily live survey count · 00:00 KST" trendMessage="" periodMessage={period} chartData={stats.live} />
          <TrendChart title="Archived Surveys" description="Daily archived survey count · 00:00 KST" trendMessage="" periodMessage={period} chartData={stats.archived} />
        </div>
      </>}
    </section>
  );
}
