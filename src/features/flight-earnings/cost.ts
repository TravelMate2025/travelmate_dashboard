import type { CostCurrency, CostInput } from "./api";

/** What staff typed in the cost fields (strings until sent). */
export type CostDraft = { consolidatorId: string; amount: string; currency: CostCurrency };
export const EMPTY_COST: CostDraft = { consolidatorId: "", amount: "", currency: "NGN" };

/** Both filled, or both empty (the cost is optional when marking ticketed). */
export const costProblem = (draft: CostDraft, required: boolean): string | null => {
  const amount = draft.amount.replace(/,/g, "").trim();
  if (!required && !draft.consolidatorId && !amount) return null;
  if (!draft.consolidatorId) return "Choose the consolidator that issued the ticket.";
  if (!amount || Number.isNaN(Number(amount)) || Number(amount) < 0) return "Enter the amount we paid them, for example 138000.";
  return null;
};

export const toCostInput = (draft: CostDraft): CostInput | null =>
  draft.consolidatorId && draft.amount.trim()
    ? { consolidator_id: Number(draft.consolidatorId), amount: draft.amount.replace(/,/g, "").trim(), currency: draft.currency }
    : null;
