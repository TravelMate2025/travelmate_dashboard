// Report periods shared by the dashboard home and Report & Analytics.
// "All time" asks from long ago; the backend starts its charts at the first
// payment (users/api/services.py _chart_start), so the chart isn't empty years.

export type ReportPeriod = "This Week" | "This Month" | "Last 3 Months" | "This Year" | "All time";

/** The home page opens on This Month (decided 25 Dec 2026: This Week hid most payments). */
export const DEFAULT_PERIOD: ReportPeriod = "This Month";
export const HOME_PERIODS: ReportPeriod[] = ["This Week", "This Month", "This Year", "All time"];
export const ALL_TIME_START = "2000-01-01";

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The period's dates (to today, in the browser's calendar) and how charts group it. */
export const periodRange = (period: ReportPeriod, today: Date = new Date()) => {
  const end = ymd(today);
  const start = new Date(today);
  switch (period) {
    case "This Week":
      start.setDate(today.getDate() - ((today.getDay() + 6) % 7)); // Monday
      return { start: ymd(start), end, groupBy: "day" as const };
    case "This Month":
      start.setDate(1);
      return { start: ymd(start), end, groupBy: "day" as const };
    case "Last 3 Months":
      start.setMonth(today.getMonth() - 3);
      return { start: ymd(start), end, groupBy: "week" as const };
    case "This Year":
      start.setMonth(0, 1);
      return { start: ymd(start), end, groupBy: "month" as const };
    case "All time":
      return { start: ALL_TIME_START, end, groupBy: "month" as const };
  }
};

/** Growth against "the period before" means nothing for All time. */
export const showsGrowth = (period: string) => period !== "All time";
