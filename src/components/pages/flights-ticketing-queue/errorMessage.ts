import { pricingErrorMessage } from "@/hooks/api/pricing";

/** A readable message for errors on the Ticketing Queue page and its dialogs. */
export const ticketingErrorMessage = (e: unknown): string =>
  pricingErrorMessage(e, "This needs a role with Flights Operations (refunds: Flights Operations and Finance). Ask a super admin.");
