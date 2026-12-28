/** Naira amounts as the backend sends them (already converted), shown in full. */
export const formatNaira = (value?: number | null) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(value || 0)
  );

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** "What we earned" explained, with the flights left out of it and why. */
export const earnedNote = (costNotRecorded?: number, awaiting?: number) =>
  `What we kept on flights: what customers paid, less refunds, what we paid the consolidator and Flutterwave's fee. Hotels and transfers aren't included.` +
  ((costNotRecorded ?? 0) > 0
    ? ` ${costNotRecorded} flight booking${costNotRecorded === 1 ? "" : "s"} in this period ${costNotRecorded === 1 ? "has" : "have"} no consolidator cost yet and ${costNotRecorded === 1 ? "isn't" : "aren't"} in this figure: add it on the booking page.`
    : "") +
  ((awaiting ?? 0) > 0
    ? ` ${awaiting} paid flight ${plural(awaiting!, "booking isn't", "bookings aren't")} ticketed or refunded yet, so ${plural(awaiting!, "it isn't", "they aren't")} in this figure either: that money is still owed to the airline or the customer.`
    : "");
