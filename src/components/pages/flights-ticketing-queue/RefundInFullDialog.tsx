"use client";
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QueueRow, TicketingQueueService } from "@/services/flightsTicketing";
import { ticketingErrorMessage } from "./errorMessage";
import { showSuccessToast } from "@/utils/toasters";

type Props = { row: QueueRow; onOpenChange: (open: boolean) => void; onSaved: () => void };

/** A booking that wasn't ticketed in time: give the customer back everything
 *  they paid (no Flutterwave fee kept, it was our failure) and close it. */
const RefundInFullDialog = ({ row, onOpenChange, onSaved }: Props) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = `${row.paid_amount ?? row.amount} ${row.paid_currency ?? row.currency}`;

  const refund = async () => {
    setSaving(true);
    setError(null);
    try {
      await TicketingQueueService.refundInFull(row.id);
      showSuccessToast({ message: `Refunding ${amount} to the customer`, description: "The booking is closed and the customer has been told." });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(ticketingErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b-[1px] border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">Refund in full · {row.reference}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6 space-y-4 text-[14px] text-[#181818]">
          <p>
            This booking wasn&apos;t ticketed by its deadline, so the airline released the seats. This sends the customer back
            everything they paid, <span className="font-[600]">{amount}</span>, through Flutterwave. We keep no fee: it was our failure,
            not the customer&apos;s choice.
          </p>
          <p>The booking is then closed as cancelled and the customer is told the refund is on its way.</p>
          <p className="text-[13px] text-[#4E4F52]">If a consolidator can still rebook the trip, use Enter tickets instead. A refund can&apos;t be undone.</p>
          {error && <p role="alert" className="text-red-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => onOpenChange(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Not now</button>
            <button type="button" onClick={refund} disabled={saving} className="bg-red-600 text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">
              {saving ? "Refunding…" : `Refund ${amount}`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RefundInFullDialog;
