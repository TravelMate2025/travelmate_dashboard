import { useCallback, useState } from "react";
import { ActionResult, RefundAmountChoice, TicketingQueueService } from "@/services/flightsTicketing";
import { ticketingErrorMessage } from "@/components/pages/flights-ticketing-queue/errorMessage";

export type RefundMode = "refund" | "retry";
export type RefundChoice = { amount: RefundAmountChoice; reason: string };

/** Refund a booking not ticketed in time (refund), or send a refund Flutterwave refused again (retry).
 *  No choice on a retry sends the same amount. Returns the result, or null with `error` set. */
export function useSendRefund() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = useCallback(async (bookingId: string, mode: RefundMode, choice?: RefundChoice): Promise<ActionResult | null> => {
    setSaving(true);
    setError(null);
    try {
      return mode === "refund"
        ? await TicketingQueueService.refund(bookingId, choice ?? { amount: "full", reason: "" })
        : await TicketingQueueService.retryRefund(bookingId, choice);
    } catch (e) {
      setError(ticketingErrorMessage(e));
      return null;
    } finally {
      setSaving(false);
    }
  }, []);

  return { send, saving, error };
}
