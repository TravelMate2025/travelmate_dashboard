import type { OutsideRefundInput } from "./api";

/** What's wrong with the form, by field (the server checks again). */
export const outsideRefundProblems = (input: OutsideRefundInput, paid: number, today: string): Record<string, string> => {
  const problems: Record<string, string> = {};
  const amount = Number(input.amount.replace(/,/g, ""));
  if (!input.amount.trim() || Number.isNaN(amount) || amount <= 0) problems.amount = "Enter the amount you paid back.";
  else if (amount > paid) problems.amount = "That's more than the customer paid.";
  if (!input.refunded_on) problems.refunded_on = "Enter the day you paid it back.";
  else if (input.refunded_on > today) problems.refunded_on = "The day can't be in the future.";
  return problems;
};
