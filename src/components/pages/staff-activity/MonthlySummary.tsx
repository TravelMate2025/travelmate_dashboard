"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import StaffActivityService, { Holiday, RoleTable, Summary } from "@/services/staffActivity";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";
import { Chip, card, errorText, help, hoursText, input, lagosToday, minutesText, moneyText, primary, secondary, td, th } from "./common";

type Column = { label: string; key: string; help: string; format?: (v: unknown) => string };

const ROLE_COLUMNS: Record<RoleTable["key"], { about: string; columns: Column[] }> = {
  flights: {
    about: "Work only this role does: getting paid bookings to a consolidator and ticketed on time.",
    columns: [
      { label: "PNRs sent", key: "pnrs_sent", help: "Bookings they sent or handed to a consolidator" },
      { label: "Tickets entered", key: "tickets_entered", help: "Ticket numbers they typed in" },
      { label: "Payment to PNR sent", key: "payment_to_pnr_minutes", help: "Average time from the customer paying to the PNR being sent", format: minutesText },
      { label: "Missed deadlines", key: "missed_deadlines", help: "PNRs sent after the ticketing deadline" },
    ],
  },
  support: {
    about: "How many customers they helped, and how fast.",
    columns: [
      { label: "Chats answered", key: "chats_answered", help: "Chats they replied in" },
      { label: "First reply", key: "first_reply_minutes", help: "Average time from the customer's first message to their first reply, in chats they answered first", format: minutesText },
      { label: "Tickets resolved", key: "tickets_resolved", help: "Support tickets they marked resolved" },
      { label: "Escalated", key: "tickets_escalated", help: "Support tickets they escalated to another role" },
    ],
  },
  finance: {
    about: "Refunds and price changes they handled.",
    columns: [
      { label: "Refunds", key: "refunds", help: "Cancellations they confirmed with a refund" },
      { label: "Refunded", key: "refunded", help: "Total refunded, in each currency", format: moneyText },
      { label: "Time to refund", key: "time_to_refund_hours", help: "Average time from the customer asking to cancel to the refund being confirmed", format: hoursText },
      { label: "Price changes", key: "price_changes", help: "Changes in Pricing (commissions, markups)" },
    ],
  },
  content: {
    about: "What they published or updated on the website and app.",
    columns: [
      { label: "Published", key: "published", help: "New items: FAQs, policies, Flights Home sections, training" },
      { label: "Edited", key: "edited", help: "Changes to existing items, including deleting them" },
      { label: "FAQs and policies", key: "faqs_policies", help: "Of those, changes to FAQs and policies" },
    ],
  },
};

/** The last 12 months, newest first: [value, label] */
const monthOptions = () => {
  const [y, m] = lagosToday().split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    return [value, i === 0 ? `${label} (so far)` : label] as const;
  });
};

const Holidays = ({ year, onChanged }: { year: number; onChanged: () => void }) => {
  const [list, setList] = useState<Holiday[] | null>(null);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const load = useCallback(() => {
    StaffActivityService.holidays(year).then(setList).catch((e) => showErrorToast({ message: errorText(e) }));
  }, [year]);
  useEffect(load, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await StaffActivityService.addHoliday(date, name.trim());
      showSuccessToast({ message: "Public holiday added" });
      setDate("");
      setName("");
      load();
      onChanged();
    } catch (err) {
      showErrorToast({ message: errorText(err) });
    } finally {
      setSaving(false);
    }
  };
  const remove = async (h: Holiday) => {
    try {
      await StaffActivityService.removeHoliday(h.id);
      load();
      onChanged();
    } catch (err) {
      showErrorToast({ message: errorText(err) });
    }
  };

  return (
    <section aria-labelledby="holidays" className="space-y-3">
      <div className="space-y-1 max-w-[760px]">
        <h2 id="holidays" className="text-[17px] font-semibold text-[#181818]">Public holidays {year}</h2>
        <p className={help}>
          Working days are Monday to Friday without these days. Christmas, Boxing Day, New Year, Easter, Workers&apos; Day, Democracy Day and Independence Day are filled in. Add the Eids and the Prophet&apos;s birthday when the government announces their dates, and any extra day off it declares.
        </p>
      </div>
      <form onSubmit={add} className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
          Date
          <input type="date" required className={input} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
          Name
          <input required maxLength={120} className={`${input} min-w-[220px]`} placeholder="e.g. Eid al-Fitr" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="submit" className={primary} disabled={saving || !date || !name.trim()}>Add holiday</button>
      </form>
      <ul className={`${card} divide-y divide-[#EBECED] max-w-[560px]`}>
        {(list ?? []).map((h) => (
          <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
            <span>
              <strong>{new Date(`${h.date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</strong> · {h.name}
            </span>
            <button type="button" onClick={() => remove(h)} className="text-[13px] font-semibold text-[#9b1c28]" aria-label={`Remove ${h.name}`}>
              Remove
            </button>
          </li>
        ))}
        {list && !list.length && <li className="px-4 py-3 text-[13px] text-[#4E4F52]">No public holidays for {year} yet.</li>}
      </ul>
    </section>
  );
};

const RoleSection = ({ table }: { table: RoleTable }) => {
  const { about, columns } = ROLE_COLUMNS[table.key];
  return (
    <section aria-labelledby={`role-${table.key}`} className="space-y-2 min-w-0">
      <h2 id={`role-${table.key}`} className="text-[17px] font-semibold text-[#181818]">{table.title}</h2>
      <p className={help}>{about}</p>
      <div className="overflow-x-auto border border-[#DEDFE1] rounded-xl bg-white">
        <table className="w-full min-w-[520px] border-separate border-spacing-0">
          <thead>
            <tr>
              <th scope="col" className={th}>Staff member</th>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={th} title={c.help}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r) => (
              <tr key={r.person.email}>
                <th scope="row" className={`${td} text-left font-semibold`}>{r.person.name}</th>
                {columns.map((c) => (
                  <td key={c.key} className={td}>{c.format ? c.format(r[c.key]) : String(r[c.key] ?? "—")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="text-[12px] text-[#4E4F52] space-y-[2px]">
        {columns.map((c) => (
          <li key={c.key}><strong>{c.label}:</strong> {c.help}.</li>
        ))}
      </ul>
    </section>
  );
};

/** Monthly summary: the same measures for everyone, then each role's own work. */
const MonthlySummary = () => {
  const options = useMemo(monthOptions, []);
  const params = useSearchParams();
  const asked = params.get("month");
  const [month, setMonth] = useState(asked && options.some(([v]) => v === asked) ? asked : options[1][0]);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(() => {
    setData(null);
    StaffActivityService.summary(month).then((s) => (setData(s), setError(null))).catch((e) => setError(errorText(e)));
  }, [month]);
  useEffect(load, [load]);

  const download = async () => {
    setDownloading(true);
    try {
      await StaffActivityService.download(month);
    } catch (e) {
      showErrorToast({ message: errorText(e) });
    } finally {
      setDownloading(false);
    }
  };

  const stats = data
    ? [
        ["Staff", String(data.totals.staff), "Staff accounts with a role, without super admins"],
        ["Working days", String(data.working_days), data.partial ? "Monday to Friday without public holidays, up to today" : "Monday to Friday without public holidays"],
        ["Hours active, all staff", data.totals.hours_text, "Added up for everyone"],
        ["Need a look", String(data.totals.needs_look), "See the Status column"],
      ]
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1 max-w-[700px]">
          <h1 className="lg:text-[20px] text-[16px] font-semibold text-[#181818]">Monthly summary</h1>
          <p className={help}>
            How much each staff member worked in the month. Super admins get it by email on the 1st at 08:00, with the spreadsheet attached. Use it to start a conversation, not as an automatic pay rule: someone with fewer chats may have had harder ones.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
            Month
            <select className={`${input} min-w-[200px] h-11`} value={month} onChange={(e) => setMonth(e.target.value)}>
              {options.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <button type="button" className={`${primary} h-11`} onClick={download} disabled={downloading}>
            {downloading ? "Preparing…" : "Download spreadsheet"}
          </button>
        </div>
      </div>
      <p className="text-[12px] text-[#4E4F52] -mt-5">The spreadsheet has the Everyone table, one sheet per role, and every step of the month.</p>

      {error && <p className="text-[13px] text-[#9b1c28]">{error}</p>}
      {!data && !error && <p className={help}>Loading…</p>}

      {data && (
        <>
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
            {stats.map(([label, value, about]) => (
              <div key={label} className={`${card} p-4 space-y-1`}>
                <span className="block text-[13px] text-[#4E4F52]">{label}</span>
                <strong className={`block text-[20px] sm:text-[26px] break-words ${label === "Need a look" && value !== "0" ? "text-[#9b1c28]" : "text-[#181818]"}`}>{value}</strong>
                <span className="block text-[12px] text-[#4E4F52]">{about}</span>
              </div>
            ))}
          </div>

          <section aria-labelledby="everyone" className="space-y-2">
            <h2 id="everyone" className="text-[17px] font-semibold text-[#181818]">Everyone</h2>
            <p className={`${help} max-w-[760px]`}>
              The same measures for every role. <strong>Needs a look</strong> means active on fewer than half the working days, or under half the usual hours of the others in their role (only when two or more people share it). Days active counts any day they used the dashboard, weekends included.
            </p>
            <div className="overflow-x-auto border border-[#DEDFE1] rounded-xl bg-white">
              <table className="w-full min-w-[860px] border-separate border-spacing-0">
                <thead>
                  <tr>
                    <th scope="col" className={`${th} w-[19%]`}>Staff member</th>
                    <th scope="col" className={`${th} w-[17%]`}>Role</th>
                    <th scope="col" className={`${th} w-[11%]`}>Days active</th>
                    <th scope="col" className={`${th} w-[11%]`}>Hours active</th>
                    <th scope="col" className={`${th} w-[11%]`}>Average a day</th>
                    <th scope="col" className={`${th} w-[8%]`}>Steps</th>
                    <th scope="col" className={`${th} w-[23%]`}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.everyone.map((r) => (
                    <tr key={r.person.email}>
                      <th scope="row" className={`${td} text-left font-semibold`}>
                        {r.person.name}
                        <span className="block text-[12px] font-normal text-[#4E4F52]">{r.person.email}</span>
                      </th>
                      <td className={td}>{r.role || "No role"}</td>
                      <td className={`${td} ${r.days_active < r.working_days / 2 ? "text-[#9b1c28] font-semibold" : ""}`}>{r.days_active} of {r.working_days}</td>
                      <td className={td}>{r.hours_text}</td>
                      <td className={td}>{r.average_text}</td>
                      <td className={td}>{r.steps}</td>
                      <td className={td}>
                        {r.needs_look ? <Chip tone="flag">Needs a look</Chip> : <Chip tone="ok">OK</Chip>}
                        {r.reasons.map((reason) => (
                          <span key={reason} className="block mt-1 text-[12px] text-[#5c1018]">{reason}</span>
                        ))}
                      </td>
                    </tr>
                  ))}
                  {!data.everyone.length && (
                    <tr><td colSpan={7} className={`${td} text-center text-[#4E4F52] py-8`}>No staff accounts this month.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {data.roles.length > 0 && (
            <div className="grid gap-8 grid-cols-1 2xl:grid-cols-2">
              {data.roles.map((t) => (
                <RoleSection key={t.key} table={t} />
              ))}
            </div>
          )}
          <p className="text-[12px] text-[#4E4F52]">
            Someone with roles in two areas appears in both tables. Hours active is an estimate from dashboard use, not a timesheet.
          </p>

          <Holidays year={Number(data.from.slice(0, 4))} onChanged={load} />
        </>
      )}
    </div>
  );
};

export default MonthlySummary;
