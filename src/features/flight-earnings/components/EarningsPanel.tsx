"use client";

import { useState } from "react";
import { pricingErrorMessage } from "@/hooks/api/pricing";
import { showSuccessToast } from "@/utils/toasters";
import type { Earnings } from "../api";
import { EMPTY_COST, costProblem, toCostInput, type CostDraft } from "../cost";
import { useRecordCost } from "../hooks";
import { ConsolidatorCostFields } from "./ConsolidatorCostFields";

const naira = (v: string | null) =>
  v === null ? "N/A" : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2 }).format(Number(v));

const STATUS_TEXT: Record<Earnings["status"], string> = {
  recorded: "What we kept after paying the consolidator and Flutterwave's fee.",
  not_ticketed: "No ticket was issued and the customer was refunded: nothing earned (what's left is Flutterwave's fee).",
  not_settled: "Not ticketed or refunded yet, so nothing is earned: the money is still owed to the airline (once ticketed) or to the customer (if refunded).",
  cost_not_recorded: "Not worked out yet: record what we paid the consolidator below. Until then this booking isn't in \"What we earned\".",
  no_rate: "Can't be worked out: there's no exchange rate for the day the customer paid.",
};

const Row = ({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) => (
  <div className="flex justify-between gap-4 text-[14px]">
    <span className="text-[#4E4F52]">{label}</span>
    <span className={strong ? "font-semibold text-[#181818]" : "text-[#181818]"}>{value}</span>
  </div>
);

/**
 * The booking page's real earnings: customer paid, refunded, paid to the
 * consolidator, Flutterwave's fee, and what we kept (flights_plan.md, 25 Dec
 * 2026). Flights Operations staff record or correct the consolidator's cost.
 */
export const EarningsPanel = ({
  bookingId,
  earnings,
  canEdit,
  onSaved,
}: {
  bookingId: string;
  earnings: Earnings;
  canEdit: boolean;
  onSaved: (airlineOrder: unknown) => void;
}) => {
  const fromEarnings = (): CostDraft =>
    earnings.cost_entered
      ? { consolidatorId: String(earnings.issuing_consolidator?.id ?? ""), amount: earnings.cost_entered.amount, currency: earnings.cost_entered.currency }
      : EMPTY_COST;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CostDraft>(fromEarnings);
  const [error, setError] = useState<string | null>(null);
  const save = useRecordCost(bookingId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = costProblem(draft, true);
    const input = toCostInput(draft);
    if (problem || !input) return setError(problem);
    setError(null);
    save.mutate(input, {
      onSuccess: (res) => {
        showSuccessToast({ message: "Consolidator cost saved" });
        setEditing(false);
        onSaved(res.airline_order);
      },
      onError: (err) => setError(pricingErrorMessage(err, "This needs a role with Flights Operations. Ask a super admin.")),
    });
  };

  return (
    <section aria-labelledby="earnings-h" className="space-y-3">
      <div>
        <h3 id="earnings-h" className="text-[14px] font-semibold text-[#181818]">Real earnings</h3>
        <p className="text-[12px] text-[#4E4F52]">
          In naira, at the exchange rate of the day the customer paid. &quot;Our markup&quot; is what we added to the airline&apos;s
          price; &quot;We kept&quot; is what was left after the consolidator and Flutterwave.
        </p>
      </div>
      <div className="rounded-lg border border-gray-200 p-4 space-y-1.5 max-w-xl">
        <Row label="Customer paid" value={naira(earnings.customer_paid)} />
        {Number(earnings.refunded ?? 0) > 0 && <Row label="Refunded" value={`− ${naira(earnings.refunded)}`} />}
        <Row
          label={`Paid to ${earnings.issuing_consolidator?.name ?? "the consolidator"}`}
          value={earnings.consolidator_cost === null ? "Not recorded" : `− ${naira(earnings.consolidator_cost)}`}
        />
        <Row label="Flutterwave's fee" value={`− ${naira(earnings.flutterwave_fee)}`} />
        <div className="border-t border-gray-200 pt-1.5">
          <Row label="We kept" value={earnings.we_kept === null ? "Not worked out yet" : naira(earnings.we_kept)} strong />
        </div>
        <Row label="Our markup (on paper)" value={naira(earnings.markup)} />
        <p className="text-[12px] text-[#4E4F52] pt-1">{STATUS_TEXT[earnings.status]}</p>
        {earnings.cost_entered && earnings.cost_entered.currency !== "NGN" && (
          <p className="text-[12px] text-[#4E4F52]">
            Entered as {earnings.cost_entered.amount} {earnings.cost_entered.currency}.
          </p>
        )}
        {earnings.recorded_by && (
          <p className="text-[12px] text-[#4E4F52]">
            Recorded by {earnings.recorded_by}
            {earnings.recorded_at ? ` on ${new Date(earnings.recorded_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}.
          </p>
        )}
      </div>
      {canEdit && !editing && (
        <button
          type="button"
          onClick={() => {
            setDraft(fromEarnings());
            setEditing(true);
          }}
          className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-4 py-2 text-[14px]"
        >
          {earnings.cost_entered ? "Correct the consolidator cost" : "Record the consolidator cost"}
        </button>
      )}
      {canEdit && editing && (
        <form onSubmit={submit} className="space-y-3 max-w-xl">
          <ConsolidatorCostFields value={draft} onChange={setDraft} />
          {error && (
            <p role="alert" className="text-[14px] text-red-600">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" onClick={() => setEditing(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-4 py-2 text-[14px]">
              Cancel
            </button>
            <button type="submit" disabled={save.isPending} className="bg-[#023E8A] text-white font-[500] rounded-[8px] px-4 py-2 text-[14px] disabled:opacity-60">
              {save.isPending ? "Saving…" : "Save cost"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
