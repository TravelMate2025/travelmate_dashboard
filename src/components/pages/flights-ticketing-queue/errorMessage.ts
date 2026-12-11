import { pricingErrorMessage } from "@/hooks/api/pricing";

/** A readable message for errors on the Ticketing Queue page and its dialogs. */
export const ticketingErrorMessage = (e: unknown): string =>
  pricingErrorMessage(e, "Only admin staff can use the ticketing queue.");
