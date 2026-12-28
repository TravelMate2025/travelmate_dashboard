"use client";

import { COST_CURRENCIES, type CostCurrency } from "../api";
import type { CostDraft } from "../cost";
import { useConsolidators } from "../hooks";

const field = "w-full py-2.5 px-3 border-[#818489] border-[1px] rounded-[8px] outline-none bg-white";

/** Who issued the ticket and exactly what we paid them (shared by "Enter ticket numbers" and the booking page). */
export const ConsolidatorCostFields = ({ value, onChange }: { value: CostDraft; onChange: (next: CostDraft) => void }) => {
  const consolidators = useConsolidators();
  return (
    <fieldset className="space-y-3">
      <legend className="text-[14px] font-[500] text-[#181818]">Issuing consolidator and cost</legend>
      <p className="text-[12px] text-[#4E4F52]">
        The consolidator that issued the ticket, and exactly what we paid them (their invoice or transfer). It&apos;s how the dashboard
        works out what we really kept on this booking.
      </p>
      <label className="block">
        <span className="block text-[13px] text-[#181818] mb-1">Consolidator</span>
        <select
          className={field}
          value={value.consolidatorId}
          onChange={(e) => onChange({ ...value, consolidatorId: e.target.value })}
          disabled={consolidators.isLoading}
        >
          <option value="">{consolidators.isLoading ? "Loading…" : "Choose…"}</option>
          {(consolidators.data ?? []).map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
              {c.is_active ? "" : " (inactive)"}
            </option>
          ))}
        </select>
        {consolidators.isError && (
          <span role="alert" className="block text-[12px] text-red-600 mt-1">
            Couldn&apos;t load the consolidators. Reload the page and try again.
          </span>
        )}
      </label>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <label className="block">
          <span className="block text-[13px] text-[#181818] mb-1">Amount we paid</span>
          <input
            className={`${field} font-mono`}
            inputMode="decimal"
            placeholder="e.g. 138000"
            value={value.amount}
            onChange={(e) => onChange({ ...value, amount: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="block text-[13px] text-[#181818] mb-1">Currency</span>
          <select className={field} value={value.currency} onChange={(e) => onChange({ ...value, currency: e.target.value as CostCurrency })}>
            {COST_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  );
};
