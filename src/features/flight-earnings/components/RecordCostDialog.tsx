"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pricingErrorMessage } from "@/hooks/api/pricing";
import { showSuccessToast } from "@/utils/toasters";
import { EMPTY_COST, costProblem, toCostInput, type CostDraft } from "../cost";
import { useRecordCost } from "../hooks";
import { ConsolidatorCostFields } from "./ConsolidatorCostFields";

/** "Record cost" from the queue's Cost to record tab: who issued the ticket and what we paid them. */
export const RecordCostDialog = ({
  bookingId,
  reference,
  onOpenChange,
  onSaved,
}: {
  bookingId: string;
  reference: string;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) => {
  const [draft, setDraft] = useState<CostDraft>(EMPTY_COST);
  const [error, setError] = useState<string | null>(null);
  const save = useRecordCost(bookingId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = costProblem(draft, true);
    const input = toCostInput(draft);
    if (problem || !input) return setError(problem);
    setError(null);
    save.mutate(input, {
      onSuccess: () => {
        showSuccessToast({ message: "Consolidator cost saved" });
        onSaved();
        onOpenChange(false);
      },
      onError: (err) => setError(pricingErrorMessage(err, "This needs a role with Flights Operations. Ask a super admin.")),
    });
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="p-0 min-w-[335px] lg:min-w-[520px]">
        <DialogHeader className="border-b-[1px] border-[#DEDFE1]">
          <DialogTitle className="px-6 py-5">Record the consolidator cost · {reference}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="px-6 pb-6 space-y-4">
          <ConsolidatorCostFields value={draft} onChange={setDraft} />
          {error && (
            <p role="alert" className="text-[14px] text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => onOpenChange(false)} className="text-[#023E8A] border-[1px] border-[#023E8A] font-[500] rounded-[8px] px-5 py-2.5">
              Cancel
            </button>
            <button type="submit" disabled={save.isPending} className="bg-[#023E8A] text-white font-[500] rounded-[8px] px-5 py-2.5 disabled:opacity-60">
              {save.isPending ? "Saving…" : "Save cost"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
