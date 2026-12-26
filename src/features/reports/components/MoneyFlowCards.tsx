import { formatNaira } from "../money";

/** The summary fields these cards read (backend DashboardSummarySerializer). */
export type MoneyFlowSummary = {
  total_received?: number;
  total_refunded?: number;
  cancelled_bookings?: number;
};

const Card = ({ title, value, help }: { title: string; value: string; help: string }) => (
  <div className="rounded-2xl bg-white p-4">
    <p className="text-sm font-medium text-[#4E4F52]">{title}</p>
    <p className="mt-1 text-xl font-bold text-[#181818]">{value}</p>
    <p className="mt-1 text-[12px] text-[#4E4F52]">{help}</p>
  </div>
);

/**
 * Where the money went in the period, so the cards match the Flutterwave
 * dashboard: everything customers paid, what went back to them, and how many
 * bookings were cancelled (decided 25 Dec 2026).
 */
export const MoneyFlowCards = ({ summary }: { summary: MoneyFlowSummary | null }) => (
  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
    <Card
      title="Payments received"
      value={formatNaira(summary?.total_received)}
      help="Everything customers paid in this period, before refunds. Compare it with the Flutterwave dashboard."
    />
    <Card
      title="Refunded"
      value={formatNaira(summary?.total_refunded)}
      help="What went back to customers. Flutterwave's fee isn't refunded, so a little of each refunded payment stays."
    />
    <Card
      title="Cancelled"
      value={(summary?.cancelled_bookings ?? 0).toLocaleString()}
      help="Paid bookings later cancelled. They aren't counted as paid bookings."
    />
  </div>
);
