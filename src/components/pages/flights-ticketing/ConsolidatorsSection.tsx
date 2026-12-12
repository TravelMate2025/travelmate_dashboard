"use client";
import React, { useState } from "react";
import { Consolidator, ConsolidatorInput, ConsolidatorService } from "@/services/flightsTicketing";
import { pricingErrorMessage } from "@/hooks/api/pricing";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";

const label = "block text-[14px] font-[500] text-[#181818] mb-1";
const input = "w-full py-2.5 px-3 border-[#818489] border-[1px] rounded-[8px] outline-none bg-white";
const hint = "text-[12px] text-[#4E4F52] mt-1";

const EMPTY: ConsolidatorInput = { name: "", system: "other", contact: "", office_id: "", notes: "", is_active: true };

const SYSTEMS = {
  amadeus: "On Amadeus: tickets our booking. Their tickets show up here by themselves.",
  other: "Another system: rebooks in its own. You enter their tickets and booking reference, then release our booking.",
} as const;

/** The backend's message without the field name ("Automatic handoff uses …"),
 *  also for errors sent as a bare list or as non_field_errors. */
export const apiMessage = (e: unknown): string => {
  const data = (e as { response?: { data?: unknown } })?.response?.data;
  if (Array.isArray(data)) return data.join(" ");
  if (data && typeof data === "object") {
    if (typeof (data as { message?: unknown }).message === "string") return pricingErrorMessage(e); // flights {code, message}
    const first = Object.values(data as Record<string, unknown>)[0];
    if (typeof first === "string") return first;
    if (Array.isArray(first)) return first.join(" ");
  }
  return pricingErrorMessage(e);
};

type Props = {
  list: Consolidator[] | null;
  error: string | null;
  reload: () => void;
  /** The consolidator automatic handoff uses, if any: marked in the list. */
  automaticId: number | null;
};

/** Flights → Ticketing settings → Consolidators: the one list of consolidators we
 *  work with. Staff send PNRs to any of them by hand; one on Amadeus can also be
 *  the one automatic handoff uses (chosen under "Handoff" below). Any admin can
 *  see the list; only super admins change it (the backend enforces it). */
const ConsolidatorsSection = ({ list, error, reload, automaticId }: Props) => {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<ConsolidatorInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const start = (c: Consolidator | null) => {
    setEditing(c ? c.id : "new");
    setForm(c ? { name: c.name, system: c.system, contact: c.contact, office_id: c.office_id, notes: c.notes, is_active: c.is_active } : EMPTY);
    setSaveError(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setSaveError("Enter the consolidator's name.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { ...form, name: form.name.trim(), office_id: form.office_id.trim().toUpperCase() };
      if (editing === "new") await ConsolidatorService.create(payload);
      else if (editing !== null) await ConsolidatorService.update(editing, payload);
      showSuccessToast({ message: editing === "new" ? "Consolidator added" : "Consolidator saved" });
      setEditing(null);
      reload();
    } catch (err) {
      setSaveError(apiMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Consolidator) => {
    try {
      await ConsolidatorService.remove(c.id);
      showSuccessToast({ message: `${c.name} removed`, description: "If bookings were sent to them, they're switched off instead, so those bookings keep the name." });
      reload();
    } catch (err) {
      showErrorToast({ message: "Not removed", description: apiMessage(err) });
    }
  };

  return (
    <section className="space-y-4 max-w-[880px]" aria-labelledby="consolidators-h">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="consolidators-h" className="text-[16px] lg:text-[18px] font-semibold text-[#181818]">Consolidators</h2>
          <p className={hint}>
            Everyone who tickets for us. With &quot;Staff send the PNR by hand&quot; you choose one of them for each booking in the
            Ticketing Queue. For automatic handoff, choose one on Amadeus under Handoff below. Only super admins and roles with Flights Settings can change this list.
          </p>
        </div>
        {editing === null && (
          <button type="button" onClick={() => start(null)} className="border border-[#023E8A] text-[#023E8A] rounded-[8px] px-4 py-2 text-[13px]">
            Add consolidator
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}

      {editing !== null && (
        <form onSubmit={save} className="border border-[#DEDFE1] rounded-lg bg-white p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={label} htmlFor="consolidator-name">Name</label>
              <input id="consolidator-name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={label} htmlFor="consolidator-system">Their booking system</label>
              <select id="consolidator-system" className={input} value={form.system} onChange={(e) => setForm({ ...form, system: e.target.value as ConsolidatorInput["system"] })}>
                <option value="other">Another system (Sabre, Galileo, their own…)</option>
                <option value="amadeus">Amadeus</option>
              </select>
              <p className={hint}>{SYSTEMS[form.system]}</p>
            </div>
            <div>
              <label className={label} htmlFor="consolidator-contact">How to reach them</label>
              <input id="consolidator-contact" className={input} value={form.contact} placeholder="Email, phone or WhatsApp" onChange={(e) => setForm({ ...form, contact: e.target.value })} />
              <p className={hint}>Shown when you send them a PNR.</p>
            </div>
            <div>
              <label className={label} htmlFor="consolidator-office">Amadeus office ID (optional)</label>
              <input id="consolidator-office" className={input} value={form.office_id} maxLength={9} placeholder="e.g. LOSN82100" onChange={(e) => setForm({ ...form, office_id: e.target.value })} />
              <p className={hint}>Only for a consolidator on Amadeus. Needed if automatic handoff should go to them.</p>
            </div>
            <div className="md:col-span-2">
              <label className={label} htmlFor="consolidator-notes">Notes</label>
              <textarea id="consolidator-notes" rows={2} className={input} value={form.notes} placeholder="e.g. tickets within 2 hours on weekdays; void same day free" onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-[14px] text-[#181818]">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
              Active: staff can choose them
            </label>
          </div>
          {saveError && <p role="alert" className="text-[14px] text-red-600">{saveError}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setEditing(null)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Cancel</button>
            <button type="submit" disabled={saving} className="bg-[#023E8A] text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">{saving ? "Saving…" : "Save consolidator"}</button>
          </div>
        </form>
      )}

      {list && (
        <ul className="divide-y divide-[#EBECED] border border-[#DEDFE1] rounded-lg bg-white">
          {list.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-[14px] font-[600] text-[#181818]">
                  {c.name}
                  {!c.is_active && <span className="ml-2 text-[12px] font-[500] text-[#4E4F52]">(switched off)</span>}
                  {c.id === automaticId && (
                    <span className="ml-2 text-[12px] font-[500] text-[#023E8A] bg-[#E6EEF8] rounded px-2 py-0.5" title="Paid bookings are handed to them automatically">
                      Automatic handoff
                    </span>
                  )}
                </p>
                <p className="text-[13px] text-[#4E4F52]">{c.system === "amadeus" ? "On Amadeus" : "Another system"}{c.contact ? ` · ${c.contact}` : ""}{c.office_id ? ` · ${c.office_id}` : ""}</p>
                {c.notes && <p className="text-[13px] text-[#4E4F52] mt-1">{c.notes}</p>}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => start(c)} className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5 text-[13px]">Edit</button>
                <button type="button" onClick={() => remove(c)} className="border border-red-600 text-red-600 rounded-[6px] px-3 py-1.5 text-[13px]">Remove</button>
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="p-4 text-[13px] text-[#4E4F52]">None yet. Add the consolidators you work with.</li>}
        </ul>
      )}
    </section>
  );
};

export default ConsolidatorsSection;
