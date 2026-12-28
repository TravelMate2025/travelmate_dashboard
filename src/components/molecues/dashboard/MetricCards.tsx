import React from "react";
import { HomeSummary, StatCard, TimeFilterDropdown } from "@/app/Dashboard/page";
import { MoneyFlowCards, earnedNote } from "@/features/reports";

const naira = (value?: number) => {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);
};

/** The home figures for the chosen period, from Report & Analytics (naira at the payment day's rate). */
const Statistics = ({
  summary,
  selectedOption,
  setSelectedOption,
}: {
  summary: HomeSummary | null;
  selectedOption: string;
  setSelectedOption: (value: string) => void;
}) => (
  <div className="space-y-4 px-3">
    <TimeFilterDropdown selectedOption={selectedOption} setSelectedOption={setSelectedOption} />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard title="New users" value={(summary?.total_users ?? 0).toLocaleString()} icon="/assets/icons/ana-users.svg" />
      <StatCard title="Paid bookings" value={(summary?.total_bookings ?? 0).toLocaleString()} icon="/assets/icons/ana-bookings.svg" />
      <StatCard title="Customers paid" value={naira(summary?.total_revenue)} icon="/assets/icons/ana-revenue.svg" />
      <StatCard title="What we earned" value={naira(summary?.total_earned)} icon="/assets/icons/ana-revenue.svg" />
    </div>
    <MoneyFlowCards summary={summary} />
    <p className="text-[12px] text-[#4E4F52]">
      For the period chosen, in naira at the exchange rate of the day each customer paid. &quot;Customers paid&quot; is
      after refunds. &quot;What we earned&quot;: {earnedNote(summary?.cost_not_recorded_bookings, summary?.awaiting_ticket_or_refund_bookings)} Full details on Report &amp;
      Analytics.
    </p>
  </div>
);

export default Statistics;
