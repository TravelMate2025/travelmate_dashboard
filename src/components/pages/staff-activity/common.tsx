"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthContext } from "@/context/AuthContext";
import { pricingErrorMessage } from "@/hooks/api/pricing";

export const th = "px-3 py-3 text-left text-[12px] font-[600] text-[#4E4F52] bg-[#f8fafc] border-b border-[#DEDFE1] whitespace-nowrap";
export const td = "px-3 py-3 text-[13px] text-[#181818] align-top border-b border-[#EBECED]";
export const help = "text-[13px] text-[#4E4F52] leading-relaxed";
export const card = "bg-white border border-[#DEDFE1] rounded-xl";
export const button = "h-10 px-4 rounded-lg text-[14px] font-semibold disabled:opacity-50";
export const primary = `${button} bg-[#023E8A] text-white hover:bg-[#012a5e]`;
export const secondary = `${button} border border-[#CCD8E8] bg-white text-[#023E8A] hover:bg-[#f4f7fb]`;
export const input = "h-10 px-3 border border-[#CCD8E8] rounded-lg text-[14px] text-[#181818] bg-white";

export const errorText = (e: unknown) => pricingErrorMessage(e, "Only super admins can see staff activity.");

export const AREAS: Array<[string, string]> = [
  ["", "All areas"],
  ["flights", "Flights"],
  ["flights_settings", "Flights settings"],
  ["finance", "Refunds"],
  ["pricing", "Pricing"],
  ["support", "Customer support"],
  ["bookings", "Bookings"],
  ["content", "Content"],
  ["training", "Training"],
  ["users", "Users and roles"],
  ["auth", "Sign-in and sign-out"],
  ["dashboard", "Dashboard"],
  ["django_admin", "Django admin"],
];
export const areaName = (area: string) => AREAS.find(([key]) => key === area)?.[1] ?? area.replace(/_/g, " ");

const LAGOS = "Africa/Lagos";
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: LAGOS });
export const dateOf = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: LAGOS });
/** Today in Lagos as YYYY-MM-DD */
export const lagosToday = () => new Date().toLocaleDateString("en-CA", { timeZone: LAGOS });

export const minutesText = (m: unknown) => {
  if (typeof m !== "number") return "—";
  if (m < 60) return `${Math.round(m)} min`;
  const h = Math.floor(m / 60);
  const rest = Math.round(m % 60);
  return rest ? `${h}h ${String(rest).padStart(2, "0")}m` : `${h}h`;
};
export const hoursText = (h: unknown) => {
  if (typeof h !== "number") return "—";
  return h >= 24 ? `${(h / 24).toFixed(1)} days` : `${h.toFixed(1)} h`;
};
const SYMBOL: Record<string, string> = { NGN: "₦", USD: "$", GBP: "£", EUR: "€" };
export const moneyText = (amounts: unknown) => {
  const entries = Object.entries((amounts as Record<string, string>) || {});
  if (!entries.length) return "—";
  return entries
    .map(([currency, total]) => `${SYMBOL[currency] ?? `${currency} `}${Number(total).toLocaleString("en-GB", { maximumFractionDigits: 2 })}`)
    .join(" · ");
};

export const Chip = ({ tone, children }: { tone: "ok" | "flag" | "grey"; children: React.ReactNode }) => {
  const tones = { ok: "text-[#0b6b3a] bg-[#e3f4ea]", flag: "text-[#9b1c28] bg-[#fbe7e9]", grey: "text-[#4E4F52] bg-[#EBECED]" };
  return <span className={`inline-block text-[12px] font-medium px-2 py-[3px] rounded-full whitespace-nowrap ${tones[tone]}`}>{children}</span>;
};

/** Tabs between the log and the summary, and the super-admin check. */
export const StaffActivityShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isSuperuser = Boolean(useAuthContext()?.user?.isSuperuser);
  const tabs = [
    ["/Dashboard/staff-activity", "Activity log"],
    ["/Dashboard/staff-activity/summary", "Monthly summary"],
  ];
  if (!isSuperuser) {
    return <div className="p-4 text-[14px] text-[#4E4F52]">Only super admins can see staff activity.</div>;
  }
  return (
    <div className="p-4 space-y-6">
      <nav aria-label="Staff activity" className="flex gap-2 border-b border-[#DEDFE1]">
        {tabs.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={`px-4 py-3 text-[14px] font-semibold -mb-px border-b-2 ${pathname === href ? "border-[#023E8A] text-[#023E8A]" : "border-transparent text-[#4E4F52] hover:text-[#181818]"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
};
