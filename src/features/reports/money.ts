/** Naira amounts as the backend sends them (already converted), shown in full. */
export const formatNaira = (value?: number | null) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(value || 0)
  );

/** "What we earned" explained, with the flights whose consolidator cost is still missing. */
export const earnedNote = (costNotRecorded?: number) =>
  `What we kept on flights: what customers paid, less refunds, what we paid the consolidator and Flutterwave's fee. Hotels and transfers aren't included.` +
  ((costNotRecorded ?? 0) > 0
    ? ` ${costNotRecorded} flight booking${costNotRecorded === 1 ? "" : "s"} in this period ${costNotRecorded === 1 ? "has" : "have"} no consolidator cost yet and ${costNotRecorded === 1 ? "isn't" : "aren't"} in this figure: add it on the booking page.`
    : "");
