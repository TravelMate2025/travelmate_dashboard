"use client";
import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Consolidator, ConsolidatorService, QueueRow, TicketingQueueService } from "@/services/flightsTicketing";
import { ticketingErrorMessage } from "./errorMessage";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";

type Props = { row: QueueRow; onOpenChange: (open: boolean) => void; onSaved: () => void };

const input = "w-full py-2.5 px-3 border-[#818489] border-[1px] rounded-[8px] outline-none bg-white";

/** Copy a booking's details to the consolidator yourself, then record who it went to. */
export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    showSuccessToast({ message: "Copied", description: "Paste it into your email or message to the consolidator." });
  } catch {
    showErrorToast({ message: "Couldn't copy", description: "Select the text and copy it by hand." });
  }
};

/** Manual handoff: the details to send, and "I've sent it to …". */
const MarkSentDialog = ({ row, onOpenChange, onSaved }: Props) => {
  const [consolidators, setConsolidators] = useState<Consolidator[] | null>(null);
  const [chosen, setChosen] = useState<number | null>(row.sent?.consolidator_id ?? null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ConsolidatorService.list()
      .then((all) => setConsolidators(all.filter((c) => c.is_active)))
      .catch((e) => setError(ticketingErrorMessage(e)));
  }, []);
  const picked = consolidators?.find((c) => c.id === chosen);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (chosen === null) {
      setError("Choose who you sent it to.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await TicketingQueueService.markSent(row.id, chosen, note.trim());
      showSuccessToast({ message: `Marked as sent to ${picked?.name ?? "the consolidator"}` });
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
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[640px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b-[1px] border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">Send to a consolidator · {row.reference}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="px-6 pb-6 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[14px] font-[500] text-[#181818]">1. Copy the details and send them</p>
              {row.send_details && (
                <button type="button" onClick={() => copyText(row.send_details!)} className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5 text-[13px]">Copy details</button>
              )}
            </div>
            <textarea readOnly aria-label="Booking details to send" rows={9} value={row.send_details ?? ""} className={`${input} font-mono text-[12px]`} />
            <p className="text-[12px] text-[#4E4F52]">
              Names are as on the passport. Ask the consolidator to send back the ticket numbers and, if they rebook in their own system, their booking reference.
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-[14px] font-[500] text-[#181818] mb-1">2. Who did you send it to?</legend>
            {consolidators?.map((c) => (
              <label key={c.id} className="flex items-start gap-2 text-[14px] text-[#181818]">
                <input type="radio" name="consolidator" checked={chosen === c.id} onChange={() => setChosen(c.id)} className="mt-1" />
                <span>
                  {c.name}
                  <span className="block text-[12px] text-[#4E4F52]">
                    {c.system === "amadeus" ? "On Amadeus: their tickets show up here by themselves" : "Another system: you'll enter their tickets and booking reference"}
                    {c.contact ? ` · ${c.contact}` : ""}
                  </span>
                </span>
              </label>
            ))}
            {consolidators?.length === 0 && (
              <p className="text-[13px] text-[#4E4F52]">No consolidators yet. A super admin adds them in Flight ticketing settings.</p>
            )}
          </fieldset>

          <label className="block">
            <span className="block text-[14px] font-[500] text-[#181818] mb-1">Note (optional)</span>
            <input className={input} value={note} placeholder="e.g. emailed at 10:05, they confirmed by WhatsApp" onChange={(e) => setNote(e.target.value)} maxLength={500} />
          </label>
          {row.sent && <p className="text-[12px] text-[#4E4F52]">Already sent to {row.sent.consolidator}. Saving again records it was sent to the one you choose now.</p>}

          {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => onOpenChange(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">Cancel</button>
            <button type="submit" disabled={saving} className="bg-[#023E8A] text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">{saving ? "Saving…" : "Mark as sent"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default MarkSentDialog;
