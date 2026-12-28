"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pricingErrorMessage } from "@/hooks/api/pricing";
import { showSuccessToast } from "@/utils/toasters";
import { OUTSIDE_METHODS, type OutsideRefundInput } from "../api";
import { useRecordOutsideRefund } from "../hooks";
import { outsideRefundProblems } from "../rules";

const field = "w-full py-2.5 px-3 border-[#818489] border-[1px] rounded-[8px] outline-none bg-white";
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const show = (amount: string, currency: string) =>
  `${currency} ${Number(amount.replace(/,/g, "")).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * "Record a refund made outside TravelMate": the customer was paid back by bank
 * transfer or cash, not through Flutterwave. Two steps, as every money action:
 * the details, then a confirmation that says exactly what is recorded. No money
 * is sent from here.
 */
export const RecordOutsideRefundDialog = ({
  bookingId,
  reference,
  paid,
  currency,
  settled,
  onOpenChange,
  onSaved,
}: {
  bookingId: string;
  reference: string;
  /** What the customer paid, and what reached us after Flutterwave's fee (if known). */
  paid: string;
  currency: string;
  settled: string | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) => {
  const today = ymd(new Date());
  const [input, setInput] = useState<OutsideRefundInput>({
    amount: "", refunded_on: today, method: "bank_transfer", reference: "", note: "", send_receipt: true,
  });
  const [confirming, setConfirming] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const save = useRecordOutsideRefund(bookingId);
  const method = OUTSIDE_METHODS.find((m) => m.value === input.method)?.label ?? "";

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    const found = outsideRefundProblems(input, Number(paid), today);
    setProblems(found);
    if (Object.keys(found).length === 0) setConfirming(true);
  };

  const record = () => {
    setError(null);
    save.mutate({ ...input, amount: input.amount.replace(/,/g, "").trim() }, {
      onSuccess: () => {
        showSuccessToast({ message: "Refund recorded" });
        onSaved();
        onOpenChange(false);
      },
      onError: (err) => {
        setConfirming(false);
        setError(pricingErrorMessage(err, "Recording a refund needs a role with both Flights Operations and Finance. Ask a flights supervisor."));
      },
    });
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[540px]">
        <DialogHeader className="border-b-[1px] border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">Record a refund made outside TravelMate · {reference}</DialogTitle>
        </DialogHeader>
        {!confirming ? (
          <form onSubmit={review} className="px-6 pb-6 space-y-4">
            <p className="text-[13px] text-[#4E4F52]">
              Use this when you paid the customer back yourself, for example by bank transfer, instead of through Flutterwave. It closes
              the booking as refunded so it isn&apos;t refunded again. No money is sent from here. The customer paid{" "}
              <strong>{show(paid, currency)}</strong>
              {settled ? <> ({show(settled, currency)} reached us after Flutterwave&apos;s fee)</> : null}.
            </p>
            <label className="block">
              <span className="block text-[14px] font-[500] text-[#181818] mb-1">Amount you paid back ({currency})</span>
              <input className={`${field} font-mono`} inputMode="decimal" placeholder={settled ?? paid} value={input.amount}
                onChange={(e) => setInput({ ...input, amount: e.target.value })} aria-invalid={Boolean(problems.amount)} />
              {problems.amount && <span className="block text-[12px] text-red-600 mt-1">{problems.amount}</span>}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-[14px] font-[500] text-[#181818] mb-1">Day you paid it</span>
                <input type="date" className={field} max={today} value={input.refunded_on}
                  onChange={(e) => setInput({ ...input, refunded_on: e.target.value })} aria-invalid={Boolean(problems.refunded_on)} />
                {problems.refunded_on && <span className="block text-[12px] text-red-600 mt-1">{problems.refunded_on}</span>}
              </label>
              <label className="block">
                <span className="block text-[14px] font-[500] text-[#181818] mb-1">How</span>
                <select className={field} value={input.method} onChange={(e) => setInput({ ...input, method: e.target.value as OutsideRefundInput["method"] })}>
                  {OUTSIDE_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="block text-[14px] font-[500] text-[#181818] mb-1">Reference (optional)</span>
              <input className={field} maxLength={100} placeholder="e.g. the bank transfer reference" value={input.reference}
                onChange={(e) => setInput({ ...input, reference: e.target.value })} />
            </label>
            <label className="block">
              <span className="block text-[14px] font-[500] text-[#181818] mb-1">Note (optional)</span>
              <input className={field} maxLength={255} placeholder="e.g. Paid back from settled funds" value={input.note}
                onChange={(e) => setInput({ ...input, note: e.target.value })} />
            </label>
            <label className="flex items-start gap-2 text-[14px] text-[#181818]">
              <input type="checkbox" className="mt-1" checked={input.send_receipt} onChange={(e) => setInput({ ...input, send_receipt: e.target.checked })} />
              <span>
                Email the customer a refund receipt
                <span className="block text-[12px] text-[#4E4F52]">Branded, with the PDF, to the account holder and the booking&apos;s contact email.</span>
              </span>
            </label>
            {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => onOpenChange(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Cancel</button>
              <button type="submit" className="bg-[#023E8A] text-white font-[500] rounded-[8px] px-5 py-2.5">Review</button>
            </div>
          </form>
        ) : (
          <div className="px-6 pb-6 space-y-4">
            <p className="text-[15px] text-[#181818]">
              Record <strong>{show(input.amount, currency)}</strong> as refunded by <strong>{method.toLowerCase()}</strong> on{" "}
              <strong>{new Date(`${input.refunded_on}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</strong>
              {input.reference ? <> (ref {input.reference})</> : null}, and close booking <strong>{reference}</strong>.
            </p>
            <p className="text-[13px] text-[#4E4F52]">
              No money is sent from here: this only records what you already paid.{" "}
              {input.send_receipt ? "The customer gets a refund receipt by email." : "The customer isn't emailed a receipt."} This can&apos;t be undone
              from the dashboard.
            </p>
            {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setConfirming(false)} disabled={save.isPending} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Back</button>
              <button type="button" onClick={record} disabled={save.isPending} className="bg-[#B42318] text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">
                {save.isPending ? "Recording…" : "Record refund"}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
