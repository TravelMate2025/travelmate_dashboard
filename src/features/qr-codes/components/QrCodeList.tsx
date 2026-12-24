"use client";

import Link from "next/link";
import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { problemOf } from "../api";
import { useDebouncedValue, useQrCodes } from "../hooks";
import { displayLink } from "../rules";

const PAGE_SIZE = 25;

/** All QR codes, newest first, with scans; search by name or short link. */
export function QrCodeList({ newHref, detailHref }: { newHref: string; detailHref: (id: string) => string }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim(), 300);
  const codes = useQrCodes({ q, page });
  const data = codes.data;
  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

  if (codes.isError && !data) {
    return (
      <div role="alert" className="max-w-xl space-y-3 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-5 text-[14px] text-[#912018]">
        <p>Couldn&apos;t load the QR codes. {problemOf(codes.error).message}</p>
        <Button variant="outline" onClick={() => codes.refetch()}>Try again</Button>
      </div>
    );
  }

  if (data && data.count === 0 && !q) {
    return (
      <div className="max-w-3xl rounded-lg border border-dashed border-[#D0D5DD] bg-white px-6 py-12 text-center">
        <h2 className="text-[17px] font-semibold text-[#181818]">No QR codes yet</h2>
        <p className="mx-auto mt-1.5 max-w-md text-[14px] text-[#4E4F52]">
          Make one for a shirt, flyer or banner. You&apos;ll get files for the printer and see every scan here.
        </p>
        <Button asChild className="mt-5 min-h-11">
          <Link href={newHref}>Make your first QR code</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-sm">
          <label htmlFor="qr-search" className="sr-only">Search QR codes</label>
          <Input
            id="qr-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or short link"
          />
        </div>
        <Button asChild className="min-h-11">
          <Link href={newHref}>+ New QR code</Link>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#EBECED] bg-white">
        <table className="w-full min-w-[820px] border-collapse text-[14px]">
          <thead>
            <tr className="text-left text-[12px] uppercase tracking-wide text-[#4E4F52]">
              <th scope="col" className="px-4 py-3 font-semibold">Name</th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Short link <span className="normal-case tracking-normal font-normal">· what the code opens</span>
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">Goes to</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Scans</th>
              <th scope="col" className="px-4 py-3 font-semibold">Made</th>
            </tr>
          </thead>
          <tbody>
            {!data &&
              Array.from({ length: 3 }, (_, i) => (
                <tr key={i} className="border-t border-[#F2F4F7]">
                  <td colSpan={5} className="px-4 py-3"><Skeleton className="h-6 w-full" /></td>
                </tr>
              ))}
            {data?.results.map((code) => (
              <tr key={code.id} className="border-t border-[#F2F4F7] hover:bg-[#F9FAFB]">
                <td className="px-4 py-3">
                  <Link href={detailHref(code.id)} className="font-semibold text-[#181818] underline-offset-2 hover:underline">
                    {code.name}
                  </Link>
                  {!code.is_active && (
                    <span className="ml-2 rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-semibold text-[#4E4F52]">Switched off</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-[13px] text-[#023E8A]">{displayLink(code.short_link)}</td>
                <td className="max-w-[260px] truncate px-4 py-3 text-[#344054]" title={code.destination_url}>
                  {displayLink(code.destination_url)}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="font-semibold text-[#181818]">{code.scans_total.toLocaleString()}</div>
                  <div className="text-[12px] text-[#4E4F52]">{code.scans_7d.toLocaleString()} in the last 7 days</div>
                </td>
                <td className="px-4 py-3 text-[#4E4F52]">{format(new Date(code.created_at), "d MMM yyyy")}</td>
              </tr>
            ))}
            {data && data.count === 0 && (
              <tr className="border-t border-[#F2F4F7]">
                <td colSpan={5} className="px-4 py-8 text-center text-[#4E4F52]">No QR codes match &quot;{q}&quot;.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-end gap-2 text-[13px] text-[#4E4F52]">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span>Page {page} of {pages}</span>
          <Button variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </nav>
      )}
    </div>
  );
}
