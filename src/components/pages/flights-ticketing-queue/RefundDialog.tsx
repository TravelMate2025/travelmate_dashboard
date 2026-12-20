"use client";
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ActionResult, RefundAmountChoice, RefundOptions, TicketingQueueService } from "@/services/flightsTicketing";
import { ticketingErrorMessage } from "./errorMessage";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";

type Props = {
  bookingId: string;
  reference: string;
  /** refund: a booking not ticketed in time; retry: send a refund Flutterwave refused again. */
  mode: "refund" | "retry";
  /** What each choice gives back; null when there's no choice (another kind of refund) or the fee can't be read now. */
  options: RefundOptions | null;
  /** retry without options: the refund's current amount, e.g. "350000.00 NGN". */
  currentAmount?: string;
  onOpenChange: (open: boolean) => void;
  onDone: (res: ActionResult) => void;
};

const RESULTS: Record<string, [ok: boolean, text: string]> = {
  refunded: [true, "Refund sent to Flutterwave. The booking is closed and the customer has been told."],
  sent: [true, "Refund sent to Flutterwave. The customer has been told it's on its way."],
  refund_failed: [false, "Flutterwave refused the refund. The booking is closed, the customer has been told it's delayed. Top up the Flutterwave balance, then Send refund again."],
  failed: [false, "Flutterwave refused the refund again: see the reason on the booking. Top up the balance in that currency, then try again."],
  already: [true, "Already done by someone else."],
};

/** Refund a booking not ticketed in time, or send a refused refund again: in full (the default, as it was
 *  our failure) or, by choice and with a reason, less the Flutterwave fee. */
const RefundDialog = ({ bookingId, reference, mode, options, currentAmount, onOpenChange, onDone }: Props) => {
  const [choice, setChoice] = useState<RefundAmountChoice>("full");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const money = (amount: string) => `${amount} ${options?.currency ?? ""}`.trim();
  const amount = options ? money(choice === "full" ? options.full : options.less_fee) : currentAmount ?? "";
  const needsReason = choice === "less_fee" && !reason.trim();

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      const body = options ? { amount: choice, reason: reason.trim() } : undefined;
      const res = mode === "refund"
        ? await TicketingQueueService.refund(bookingId, body ?? { amount: "full", reason: "" })
        : await TicketingQueueService.retryRefund(bookingId, body);
      const [ok, text] = RESULTS[res.result] ?? [true, `Done (${res.result})`];
      if (ok) showSuccessToast({ message: text });
      else showErrorToast({ message: text });
      onDone(res);
      onOpenChange(false);
    } catch (err) {
      setError(ticketingErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b-[1px] border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">{mode === "refund" ? "Refund" : "Send refund again"} · {reference}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6 space-y-4 text-[14px] text-[#181818]">
          {mode === "refund" ? (
            <p>This booking wasn&apos;t ticketed by its deadline, so the airline released the seats. The refund goes back through Flutterwave, the booking is closed as cancelled and the customer is emailed.</p>
          ) : (
            <p>Flutterwave refused this refund. Send it again once the Flutterwave balance in that currency covers it. Don&apos;t also refund from the Flutterwave dashboard, or the customer is paid twice.</p>
          )}

          {options ? (
            <fieldset className="space-y-2">
              <legend className="font-[600] mb-1">How much goes back</legend>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="radio" name="amount" checked={choice === "full"} onChange={() => setChoice("full")} className="mt-1" />
                <span>
                  <span className="font-[500]">Full amount: {money(options.full)}</span>
                  <span className="block text-[13px] text-[#4E4F52]">The default. Not ticketing in time was our failure, so we keep no fee. Flutterwave pays it from our balance in {options.currency}, which must hold the whole amount.</span>
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="radio" name="amount" checked={choice === "less_fee"} onChange={() => setChoice("less_fee")} className="mt-1" />
                <span>
                  <span className="font-[500]">Less the Flutterwave fee: {money(options.less_fee)}</span>
                  <span className="block text-[13px] text-[#4E4F52]">Only when the customer caused it (e.g. wrong passport details) or with a manager&apos;s agreement. Say why below: it&apos;s kept in the booking history and the staff log.</span>
                </span>
              </label>
              {choice === "less_fee" && (
                <label className="block">
                  <span className="text-[13px] font-[500]">Reason (required)</span>
                  <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} rows={2}
                    className="mt-1 w-full rounded-[8px] border border-[#DEDFE1] px-3 py-2 text-[14px]" />
                </label>
              )}
            </fieldset>
          ) : (
            <p>{mode === "retry" ? `Sends ${currentAmount ?? "the same amount"} again.` : "We couldn't read Flutterwave's fee just now, so only the full amount is offered. Try again later to choose."}</p>
          )}

          {error && <p role="alert" className="text-red-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => onOpenChange(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Not now</button>
            <button type="button" onClick={submit} disabled={saving || needsReason} className="bg-red-600 text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">
              {saving ? "Sending…" : `Refund ${amount}`}
            </button>
          </div>
          <p className="text-[12px] text-[#4E4F52]">A refund can&apos;t be undone. It needs a role with both Flights Operations and Finance.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RefundDialog;
