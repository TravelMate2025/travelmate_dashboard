import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";

// How flight orders reach the consolidator (backend /api/v2/admin/flights/ticketing-settings,
// flights_plan.md F4). One record; super admins only.

export type TicketingSettings = {
  handoff_method: "queue" | "owner_transfer" | "ticketing_office" | "manual";
  /** Automatic handoff goes to this consolidator from the list (on Amadeus, with an office ID). */
  automatic_consolidator: number | null;
  queue_number: string;
  queue_category: string;
  form_of_payment: "none" | "ACCOUNT" | "CASH" | "NONREFUNDABLE";
  ticketing_agreement_option: "DELAY_TO_CANCEL" | "DELAY_TO_QUEUE" | "CONFIRM";
  ticketing_deadline_hours: number;
  payment_window_minutes: number;
  remark_templates: { general?: string };
  agency_contact: Record<string, unknown>;
  enabled_sources: string[];
  excluded_carriers: string[];
  updated_at: string;
  updated_by: string | null;
};

export type TicketingSettingsInput = Omit<TicketingSettings, "updated_at" | "updated_by">;

class Service {
  async get() {
    const res = await instance.get<TicketingSettings>(env.api.flightsTicketingSettings);
    return res.data;
  }
  async save(payload: TicketingSettingsInput) {
    const res = await instance.put<TicketingSettings>(env.api.flightsTicketingSettings, payload);
    return res.data;
  }
}

const FlightsTicketingService = new Service();
export default FlightsTicketingService;

// ---------------------------------------------------------------- ticketing queue (F6)

export type QueueRow = {
  id: string;
  legacy_id: number;
  reference: string;
  pnr: string;
  state: "PAID" | "TICKETING" | string;
  ticketing_status: string;
  customer: string;
  travelers: number;
  tickets: number;
  paid_at: string | null;
  amount: string;
  currency: string;
  handed_off_at: string | null;
  ticketing_deadline: string | null;
  last_ticketing_date: string | null;
  overdue: boolean;
  handoff_error: string | null;
  last_checked_at: string | null;
  paid_amount: string | null;
  paid_currency: string | null;
  ticketed_at: string | null;
  /** Real earnings: whether staff recorded what we paid the issuing consolidator. */
  cost_recorded?: boolean;
  in_void_window: boolean;
  /** Paid, not ticketed by its deadline (Amadeus cancelled the PNR): rebook it or refund in full. */
  not_ticketed?: boolean;
  /** Not ticketed in time (nothing refunded yet), or a refund Flutterwave refused: staff may record a refund they paid by hand. */
  can_record_outside_refund?: boolean;
  /** CANCELLATION_REQUESTED only (F8): what the customer asked for. */
  cancellation: { kind: "VOID" | "AIRLINE_REFUND" | string; reason: string; requested_at: string; estimate: string | null } | null;
  /** Flutterwave's fee on the payment, taken off every refund (customers bear it). */
  gateway_fee: string | null;
  /** Manual handoff: staff send the PNR to a consolidator themselves. */
  manual: boolean;
  /** Manual, paid, not sent to anyone yet. */
  to_send: boolean;
  sent: SentTo | null;
  /** The airline's (or the consolidator's) booking reference customers use. */
  airline_reference: string | null;
  pnr_released: { by: string; at: string } | null;
  /** A consolidator on another system ticketed: our Amadeus PNR can be cancelled. */
  can_release_pnr: boolean;
  /** The text to paste to the consolidator (PNR, flights, travellers, fare). */
  send_details: string | null;
  /** The booking's refund, if any (e.g. a refused one under Refunds to send again). */
  refund?: RowRefund | null;
  /** Not ticketed in time (or its refused refund): what each refund choice gives back. */
  refund_options?: RefundOptions | null;
};

export type RefundAmountChoice = "full" | "less_fee";
export type RefundOptions = { full: string; less_fee: string; currency: string };
export type RowRefund = {
  status: string; amount: string; currency: string; failure_reason: string | null;
  cause: string | null; amount_choice: RefundAmountChoice | null; choice_reason: string | null;
};

export type SentTo = { consolidator_id: number; consolidator: string; system: "amadeus" | "other"; by: string; at: string; note: string };

export type Consolidator = {
  id: number;
  name: string;
  system: "amadeus" | "other";
  contact: string;
  office_id: string;
  notes: string;
  is_active: boolean;
  updated_at: string;
};
export type ConsolidatorInput = Omit<Consolidator, "id" | "updated_at">;

export const ConsolidatorService = {
  async list() {
    return (await instance.get<Consolidator[]>(env.api.flightsConsolidators)).data;
  },
  async create(input: ConsolidatorInput) {
    return (await instance.post<Consolidator>(env.api.flightsConsolidators, input)).data;
  },
  async update(id: number, input: Partial<ConsolidatorInput>) {
    return (await instance.patch<Consolidator>(`${env.api.flightsConsolidators}/${id}`, input)).data;
  },
  async remove(id: number) {
    await instance.delete(`${env.api.flightsConsolidators}/${id}`);
  },
};

export type QueuePage = { count: number; next: string | null; previous: string | null; results: QueueRow[] };
export type ActionResult = { result: string; airline_order: unknown };
export type ConsolidatorQueueItem = { pnr: string; created_at: string | null; segments: string[]; travelers?: string[] };

export const TicketingQueueService = {
  async list(states: string, page: number) {
    const res = await instance.get<QueuePage>(env.api.flightsTicketingQueue, { params: { state: states, page } });
    return res.data;
  },
  async resync(id: string) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/resync`, {}, { timeout: 120000 })).data;
  },
  async handoff(id: string) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/handoff`, {}, { timeout: 120000 })).data;
  },
  /** airline_reference: the consolidator's own booking reference, when it rebooked in its system. */
  async markTicketed(
    id: string,
    tickets: { travelerId: string; number: string }[],
    airline_reference?: string,
    /** Real earnings: the issuing consolidator and exactly what we paid it (optional). */
    cost?: { consolidator_id: number; amount: string; currency: string } | null,
  ) {
    const body: Record<string, unknown> = airline_reference ? { tickets, airline_reference } : { tickets };
    if (cost) Object.assign(body, { consolidator_id: cost.consolidator_id, consolidator_cost: cost.amount, consolidator_cost_currency: cost.currency });
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/mark-ticketed`, body)).data;
  },
  /** Manual handoff: staff sent the PNR to this consolidator. */
  async markSent(id: string, consolidator: number, note: string) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/mark-sent`, { consolidator, note })).data;
  },
  /** A consolidator on another system ticketed in its own: cancel our Amadeus PNR (no refund). */
  async releasePnr(id: string) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/release-pnr`, {}, { timeout: 120000 })).data;
  },
  /** F8: the consolidator voided or refunded the ticket; refund this amount (currency paid) and close the booking. */
  async confirmCancellation(id: string, amount: string) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/confirm-cancellation`, { amount }, { timeout: 120000 })).data;
  },
  /** Not ticketed in time: refund it (in full, or less the Flutterwave fee with a reason) and close the booking. */
  async refund(id: string, choice: { amount: RefundAmountChoice; reason: string }) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/refund`, choice, { timeout: 120000 })).data;
  },
  /** A refund Flutterwave refused (e.g. "Insufficient Wallet Balance"): send it again, optionally for another amount. */
  async retryRefund(id: string, choice?: { amount: RefundAmountChoice; reason: string }) {
    return (await instance.post<ActionResult>(`${env.api.flightsTicketingQueue}/${id}/retry-refund`, choice ?? {}, { timeout: 120000 })).data;
  },
  async consolidatorQueue() {
    return (await instance.get<ConsolidatorQueueItem[]>(env.api.flightsConsolidatorQueue, { timeout: 120000 })).data;
  },
};
