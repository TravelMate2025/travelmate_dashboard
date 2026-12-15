import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";

// Staff activity (backend /api/admin/staff-activity/, staff_activity_plan.md).
// Super admins only, except ping (every staff member's dashboard sends it).

export type Person = { id: number | null; email: string; name: string };
export type OnRecord = { type: string; id: string; label: string } | null;

export type Step = { id: number; at: string; kind: string; summary: string };

export type LogLine = {
  id: number;
  person: Person;
  role: string;
  area: string;
  title: string;
  /** "4 steps", "6 replies"; empty for a single step */
  count_text: string;
  started_at: string;
  ended_at: string;
  on: OnRecord;
  /** The steps of a grouped line, newest first; empty for a single step */
  steps: Step[];
};

export type LogPage = {
  count: number;
  step_count: number;
  truncated: boolean;
  page: number;
  pages: number;
  results: LogLine[];
};

export type LogFilters = { person?: string; area?: string; from?: string; to?: string; q?: string; page?: number };

export type TodayCard = {
  person: Person;
  role: string;
  minutes_active: number;
  hours_text: string;
  steps: number;
  status: "active" | "seen" | "absent";
  status_text: string;
};

export type HistoryStep = Step & { person: Person; role: string };

export type StaffPerson = { id: number; email: string; name: string; is_superuser: boolean };

export type SummaryRow = {
  person: Person;
  role: string;
  tables: string[];
  days_active: number;
  working_days: number;
  minutes_active: number;
  hours_text: string;
  average_text: string;
  steps: number;
  needs_look: boolean;
  reasons: string[];
};

export type RoleTable = {
  key: "flights" | "support" | "finance" | "content";
  title: string;
  rows: Array<{ person: Person } & Record<string, unknown>>;
};

export type Summary = {
  month: string;
  month_name: string;
  from: string;
  to: string;
  partial: boolean;
  working_days: number;
  totals: { staff: number; minutes_active: number; hours_text: string; needs_look: number };
  everyone: SummaryRow[];
  roles: RoleTable[];
};

export type Holiday = { id: number; date: string; name: string };

const url = (path: string) => env.api.staffActivity + path;
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ""));

class Service {
  ping() {
    return instance.post(url("ping/"));
  }
  async log(filters: LogFilters) {
    return (await instance.get<LogPage>(url("log/"), { params: clean(filters) })).data;
  }
  async today() {
    return (await instance.get<{ date: string; cards: TodayCard[] }>(url("today/"))).data;
  }
  async people() {
    return (await instance.get<StaffPerson[]>(url("people/"))).data;
  }
  async history(type: string, id: string) {
    return (await instance.get<HistoryStep[]>(url("history/"), { params: { type, id } })).data;
  }
  async summary(month: string) {
    return (await instance.get<Summary>(url("summary/"), { params: { month } })).data;
  }
  async download(month: string) {
    const res = await instance.get<Blob>(url("summary/download/"), { params: { month }, responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(res.data);
    link.download = `staff-summary-${month}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }
  async holidays(year: number) {
    return (await instance.get<Holiday[]>(url("holidays/"), { params: { year } })).data;
  }
  async addHoliday(date: string, name: string) {
    return (await instance.post<Holiday>(url("holidays/"), { date, name })).data;
  }
  async removeHoliday(id: number) {
    await instance.delete(url(`holidays/${id}/`));
  }
}

const StaffActivityService = new Service();
export default StaffActivityService;
