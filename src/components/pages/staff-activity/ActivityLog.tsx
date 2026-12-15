"use client";
import React, { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import StaffActivityService, {
  HistoryStep, LogLine, LogPage, OnRecord, StaffPerson, TodayCard,
} from "@/services/staffActivity";
import {
  AREAS, Chip, areaName, card, dateOf, errorText, help, input, lagosToday, primary, secondary, td, th, timeOf,
} from "./common";

const STATUS_TONE = { active: "ok", seen: "grey", absent: "flag" } as const;

/** Today at a glance: one card per staff member (super admins left out). */
const TodayCards = () => {
  const [cards, setCards] = useState<TodayCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const load = () =>
      StaffActivityService.today()
        .then((r) => live && (setCards(r.cards), setError(null)))
        .catch((e) => live && setError(errorText(e)));
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <section aria-labelledby="today" className="space-y-3">
      <div className="space-y-1">
        <h2 id="today" className="text-[16px] font-semibold text-[#181818]">Today at a glance</h2>
        <p className={help}>
          Hours active is an estimate: time the dashboard was open in front of them while they clicked, typed or scrolled, with gaps over 15 minutes not counted. &quot;Active now&quot; means in the last 10 minutes. Super admins aren&apos;t shown.
        </p>
      </div>
      {error && <p className="text-[13px] text-[#9b1c28]">{error}</p>}
      {cards && !cards.length && <p className={help}>No staff accounts yet. Invite staff in Admin Roles.</p>}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        {(cards ?? []).map((c) => (
          <div key={c.person.email} className={`${card} p-4 space-y-2`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <strong className="text-[15px] text-[#181818] break-all min-w-0">{c.person.name}</strong>
              <Chip tone={STATUS_TONE[c.status]}>{c.status_text}</Chip>
            </div>
            <p className="text-[13px] text-[#4E4F52]">{c.role || "No role"}</p>
            <div className="flex gap-6 text-[13px] text-[#4E4F52]">
              <span><strong className="block text-[20px] text-[#181818]">{c.hours_text}</strong>hours active</span>
              <span><strong className="block text-[20px] text-[#181818]">{c.steps}</strong>steps</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

/** Every step on one booking, chat or ticket, by anyone, oldest first. */
const HistoryDialog = ({ on, onClose }: { on: NonNullable<OnRecord>; onClose: () => void }) => {
  const [steps, setSteps] = useState<HistoryStep[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    StaffActivityService.history(on.type, on.id).then(setSteps).catch((e) => setError(errorText(e)));
  }, [on]);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[620px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">History of {on.label}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6 space-y-3">
          <p className={help}>Every step any staff member took on this {on.type}, oldest first.</p>
          {error && <p className="text-[13px] text-[#9b1c28]">{error}</p>}
          {steps && !steps.length && <p className={help}>No staff steps on it yet.</p>}
          <ol className="space-y-3">
            {(steps ?? []).map((s) => (
              <li key={s.id} className="flex gap-3 text-[13px]">
                <span className="w-[92px] shrink-0 text-[#4E4F52]">{dateOf(s.at)} {timeOf(s.at)}</span>
                <span>
                  <strong>{s.person.name}</strong> <span className="text-[#4E4F52]">({s.role || "no role"})</span>
                  <br />
                  {s.summary}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Line = ({ line, showDate, onRecord }: { line: LogLine; showDate: boolean; onRecord: (on: NonNullable<OnRecord>) => void }) => {
  const [open, setOpen] = useState(false);
  const grouped = line.steps.length > 1;
  return (
    <>
      <tr>
        <td className={`${td} whitespace-nowrap`}>
          {showDate && <span className="block text-[12px] text-[#4E4F52]">{dateOf(line.ended_at)}</span>}
          {timeOf(line.ended_at)}
        </td>
        <td className={td}>
          <strong>{line.person.name}</strong>
          <span className="block text-[12px] text-[#4E4F52]">{line.role || "No role"}</span>
        </td>
        <td className={td}>{areaName(line.area)}</td>
        <td className={td}>
          {grouped ? (
            <div className="flex flex-col items-start gap-2">
              <span>
                <strong>{line.title}</strong>: {line.count_text}, {timeOf(line.started_at)} to {timeOf(line.ended_at)}
              </span>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="px-3 py-1 rounded-md border border-[#CCD8E8] bg-white text-[12px] font-semibold text-[#023E8A]"
              >
                {open ? "Hide steps ▴" : "Show steps ▾"}
              </button>
            </div>
          ) : (
            line.title
          )}
        </td>
        <td className={td}>
          {line.on ? (
            <button type="button" onClick={() => onRecord(line.on!)} className="text-[#023E8A] underline underline-offset-2 text-left">
              {line.on.label}
            </button>
          ) : (
            <span className="text-[#4E4F52]">—</span>
          )}
        </td>
      </tr>
      {open &&
        line.steps.map((s) => (
          <tr key={s.id} className="bg-[#f8fafc]">
            <td className={`${td} pl-7 text-[#4E4F52]`}>{timeOf(s.at)}</td>
            <td className={td} />
            <td className={td} />
            <td className={`${td} pl-7`}>↳ {s.summary}</td>
            <td className={td} />
          </tr>
        ))}
    </>
  );
};

/** The activity log: newest first, grouped, filtered. */
const ActivityLog = () => {
  const today = lagosToday();
  const [people, setPeople] = useState<StaffPerson[]>([]);
  const [person, setPerson] = useState("");
  const [area, setArea] = useState("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState<NonNullable<OnRecord> | null>(null);

  useEffect(() => {
    StaffActivityService.people().then(setPeople).catch(() => setPeople([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await StaffActivityService.log({ person, area, from, to, q, page }));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [person, area, from, to, q, page]);
  useEffect(() => {
    load();
  }, [load]);

  const filter = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const several = from !== to;

  return (
    <div className="space-y-8">
      <div className="space-y-1 max-w-[760px]">
        <h1 className="lg:text-[20px] text-[16px] font-semibold text-[#181818]">Staff activity</h1>
        <p className={help}>
          Everything staff change in the dashboard, newest first. Steps are saved automatically when someone presses a button; just looking at pages isn&apos;t a step. Nobody can edit or delete steps, super admins included, and they&apos;re kept for 12 months. Only super admins see this page.
        </p>
      </div>

      <TodayCards />

      <section aria-labelledby="log" className="space-y-3">
        <div className="space-y-1 max-w-[760px]">
          <h2 id="log" className="text-[16px] font-semibold text-[#181818]">Activity log</h2>
          <p className={help}>
            Steps by the same person on the same booking, chat or ticket, no more than an hour apart, are one line: press Show steps to see each one. Press a booking, chat or ticket in the On column to see everything anyone did on it.
          </p>
        </div>
        <form
          className="flex flex-wrap gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            setQ(search.trim());
            setPage(1);
          }}
        >
          <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
            Staff member
            <select className={`${input} min-w-[200px]`} value={person} onChange={(e) => filter(setPerson)(e.target.value)}>
              <option value="">Everyone</option>
              {people.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}{p.is_superuser ? " (super admin)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
            Area
            <select className={`${input} min-w-[180px]`} value={area} onChange={(e) => filter(setArea)(e.target.value)}>
              {AREAS.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
            From
            <input type="date" className={input} value={from} max={today} onChange={(e) => filter(setFrom)(e.target.value || today)} />
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
            To
            <input type="date" className={input} value={to} max={today} onChange={(e) => filter(setTo)(e.target.value || today)} />
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-[#4E4F52]">
            Search
            <input
              type="search"
              className={`${input} min-w-[220px]`}
              placeholder="Booking, PNR, ticket, email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <button type="submit" className={primary}>Search</button>
          {(person || area || q || from !== today || to !== today) && (
            <button
              type="button"
              className={secondary}
              onClick={() => {
                setPerson(""); setArea(""); setFrom(today); setTo(today); setSearch(""); setQ(""); setPage(1);
              }}
            >
              Clear
            </button>
          )}
        </form>
        <p className="text-[12px] text-[#4E4F52]">Dates and times are Lagos time. Up to three months at a time.</p>

        {error && <p className="text-[13px] text-[#9b1c28]">{error}</p>}
        <div className="overflow-x-auto border border-[#DEDFE1] rounded-xl bg-white">
          <table className="w-full min-w-[820px] border-separate border-spacing-0">
            <thead>
              <tr>
                <th scope="col" className={`${th} w-[10%]`}>Time</th>
                <th scope="col" className={`${th} w-[20%]`}>Staff member</th>
                <th scope="col" className={`${th} w-[14%]`}>Area</th>
                <th scope="col" className={`${th} w-[36%]`}>What they did</th>
                <th scope="col" className={`${th} w-[20%]`}>On</th>
              </tr>
            </thead>
            <tbody>
              {(data?.results ?? []).map((line) => (
                <Line key={line.id} line={line} showDate={several} onRecord={setRecord} />
              ))}
              {data && !data.results.length && (
                <tr>
                  <td colSpan={5} className={`${td} text-center text-[#4E4F52] py-8`}>
                    {loading ? "Loading…" : "No staff steps for these filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#4E4F52]">
            <span>
              {data.count} line{data.count === 1 ? "" : "s"} · {data.step_count} step{data.step_count === 1 ? "" : "s"}
              {data.truncated ? " (only the newest 5,000 steps: narrow the dates)" : ""}
            </span>
            {data.pages > 1 && (
              <div className="flex items-center gap-2">
                <button type="button" className={secondary} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {data.page} of {data.pages}</span>
                <button type="button" className={secondary} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </div>
        )}
      </section>

      {record && <HistoryDialog on={record} onClose={() => setRecord(null)} />}
    </div>
  );
};

export default ActivityLog;
