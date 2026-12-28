// Refunds staff paid back themselves, outside TravelMate (backend
// flights services/cancellation.py record_outside_refund, 28 Dec 2026).
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";

export type OutsideMethod = "bank_transfer" | "cash" | "other";
export const OUTSIDE_METHODS: { value: OutsideMethod; label: string }[] = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

export type OutsideRefundInput = {
  amount: string;
  /** YYYY-MM-DD, the day the money was paid back. */
  refunded_on: string;
  method: OutsideMethod;
  reference: string;
  note: string;
  send_receipt: boolean;
};

export const outsideRefundApi = {
  async record(bookingId: string, input: OutsideRefundInput) {
    return (await instance.post<{ result: string; airline_order: unknown }>(
      `${env.api.flightsTicketingQueue}/${bookingId}/record-outside-refund`, input
    )).data;
  },
};
