// Receipts and e-tickets emailed to the customer (backend flights services/documents.py):
// what was sent, to whom, and Resend / Download for staff.
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";

/** airline_order.documents (staff view). */
export type FlightDocument = {
  id: number;
  kind: "payment_receipt" | "eticket" | "refund_receipt";
  title: string;
  number: string | null;
  amount: string | null;
  currency: string | null;
  issuedAt: string;
  sent_at: string | null;
  sent_to: string[];
  send_count: number;
};

const base = (bookingId: string, docId: number) => `${env.api.flightsTicketingQueue}/${bookingId}/documents/${docId}`;

export const documentsApi = {
  /** Emails it again; returns the booking's airline order with the new send history. */
  async resend(bookingId: string, docId: number) {
    return (await instance.post<{ result: string; airline_order: unknown }>(`${base(bookingId, docId)}/resend`, {})).data;
  },
  async pdf(bookingId: string, docId: number) {
    return (await instance.get<Blob>(`${base(bookingId, docId)}/pdf`, { responseType: "blob" })).data;
  },
};
