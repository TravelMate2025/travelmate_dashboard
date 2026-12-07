"use client";
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QueueRow, TicketingQueueService } from "@/services/flightsTicketing";
import { pricingErrorMessage } from "@/hooks/api/pricing";
import { showSuccessToast } from "@/utils/toasters";

type Props = { row: QueueRow; onOpenChange: (open: boolean) => void; onSaved: () => void };

/** A consolidator on another system ticketed in its own: cancel our Amadeus
 *  booking so the airline doesn't hold the same people twice. */
const ReleasePnrDialog = ({ row, onOpenChange, onSaved }: Props) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const release = async () => {
    setSaving(true);
    setError(null);
    try {
      await TicketingQueueService.releasePnr(row.id);
      showSuccessToast({ message: `PNR ${row.pnr} cancelled at Amadeus`, description: "The customer's booking and tickets are unchanged." });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(pricingErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b-[1px] border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">Release our PNR · {row.reference}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6 space-y-4 text-[14px] text-[#181818]">
          <p>
            {row.sent?.consolidator ?? "The consolidator"} ticketed this booking in their own system
            {row.airline_reference ? ` (their reference ${row.airline_reference})` : ""}. Our Amadeus booking, PNR{" "}
            <span className="font-mono">{row.pnr}</span>, still holds the same seats. Airlines can fine agencies for duplicate bookings.
          </p>
          <p>This cancels PNR <span className="font-mono">{row.pnr}</span> at Amadeus. The customer isn&apos;t refunded or told: their booking and tickets stay as they are.</p>
          <p className="text-[13px] text-[#4E4F52]">Only do this once you have their ticket numbers. It can&apos;t be undone.</p>
          {error && <p role="alert" className="text-red-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => onOpenChange(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Keep it</button>
            <button type="button" onClick={release} disabled={saving} className="bg-red-600 text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">
              {saving ? "Cancelling…" : `Cancel PNR ${row.pnr}`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReleasePnrDialog;
