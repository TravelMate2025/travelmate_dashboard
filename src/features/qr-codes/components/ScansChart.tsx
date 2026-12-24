"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { problemOf } from "../api";
import { useQrScans } from "../hooks";

const RANGES = [7, 30, 90] as const;

/** Scans per day (Lagos days), with totals. */
export function ScansChart({ id }: { id: string }) {
  const [days, setDays] = useState<(typeof RANGES)[number]>(7);
  const scans = useQrScans(id, days);
  const data = scans.data;

  return (
    <section className="space-y-4 rounded-lg border border-[#EBECED] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold text-[#181818]">Scans</h2>
          <p className="mt-0.5 text-[13px] text-[#4E4F52]">
            Each time someone opens the short link. Link previews (WhatsApp, Facebook…) aren&apos;t counted; repeat scans from the same phone are.
          </p>
        </div>
        <div role="group" aria-label="Period" className="flex gap-1">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={range === days}
              onClick={() => setDays(range)}
              className={`min-h-9 rounded-md px-3 text-[13px] font-semibold ${
                range === days ? "bg-[#E6EEF9] text-[#023E8A]" : "text-[#4E4F52] hover:bg-[#F2F4F7]"
              }`}
            >
              {range} days
            </button>
          ))}
        </div>
      </div>

      {scans.isError && !data ? (
        <div role="alert" className="space-y-2 text-[14px] text-[#912018]">
          <p>Couldn&apos;t load the scans. {problemOf(scans.error).message}</p>
          <Button variant="outline" onClick={() => scans.refetch()}>Try again</Button>
        </div>
      ) : !data ? (
        <Skeleton className="h-[240px] w-full" />
      ) : (
        <>
          <dl className="flex flex-wrap gap-8">
            {[
              ["Total", data.total],
              ["Today", data.today],
              [`Last ${data.days} days`, data.in_period],
            ].map(([label, value]) => (
              <div key={label as string}>
                <dd className="text-[28px] font-bold text-[#181818]">{(value as number).toLocaleString()}</dd>
                <dt className="text-[13px] text-[#4E4F52]">{label}</dt>
              </div>
            ))}
          </dl>
          <div className="h-[200px]" aria-label={`Scans per day over the last ${data.days} days`} role="img">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                <CartesianGrid vertical={false} stroke="#EBECED" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => format(parseISO(d), data.days === 7 ? "EEE" : "d MMM")}
                  tick={{ fontSize: 11, fill: "#4E4F52" }}
                  interval="preserveStartEnd"
                  minTickGap={16}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#4E4F52" }} />
                <Tooltip
                  labelFormatter={(d) => format(parseISO(String(d)), "EEE d MMM")}
                  formatter={(value) => [value, "Scans"]}
                />
                <Bar dataKey="scans" fill="#023E8A" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}
