// Real earnings on a flight booking (backend services/earnings.py, flights_plan.md
// "Real earnings and the issuing consolidator"): who issued the ticket, what we
// paid them, and what we kept.
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";
import { ConsolidatorService, type Consolidator } from "@/services/flightsTicketing";

export type CostCurrency = "NGN" | "USD" | "GBP";
export const COST_CURRENCIES: CostCurrency[] = ["NGN", "USD", "GBP"];

/** airline_order.earnings: amounts in naira at the payment day's rate, as decimal strings. */
export type Earnings = {
  currency: "NGN";
  customer_paid: string | null;
  refunded: string | null;
  flutterwave_fee: string | null;
  consolidator_cost: string | null;
  markup: string | null;
  we_kept: string | null;
  status: "recorded" | "not_ticketed" | "not_settled" | "cost_not_recorded" | "no_rate";
  issuing_consolidator: { id: number; name: string } | null;
  cost_entered: { amount: string; currency: CostCurrency } | null;
  recorded_by: string | null;
  recorded_at: string | null;
};

export type CostInput = { consolidator_id: number; amount: string; currency: CostCurrency };

export const earningsApi = {
  consolidators: (): Promise<Consolidator[]> => ConsolidatorService.list(),
  /** Records or corrects the cost; returns the booking's airline order with new figures. */
  async recordCost(bookingId: string, input: CostInput) {
    const res = await instance.post<{ result: string; airline_order: unknown }>(
      `${env.api.flightsTicketingQueue}/${bookingId}/consolidator-cost`, input
    );
    return res.data;
  },
};
