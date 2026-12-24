"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AccessGate } from "@/components/shared/AccessGate";
import { QrCodeDetail } from "@/features/qr-codes";
import { getSingleRouteParam } from "@/shared/lib/routeParams";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function QrCodePage() {
  const id = getSingleRouteParam(useParams(), "id") ?? "";
  return (
    <AccessGate needs="content" area="QR codes">
      <div className="p-4">
        {UUID.test(id) ? (
          <QrCodeDetail id={id} listHref="/Dashboard/qr-codes" />
        ) : (
          <div role="alert" className="max-w-xl space-y-3 rounded-lg border border-[#EBECED] bg-white p-5 text-[14px] text-[#4E4F52]">
            <p>This QR code doesn&apos;t exist.</p>
            <Link href="/Dashboard/qr-codes" className="font-semibold text-[#023E8A] hover:underline">All QR codes</Link>
          </div>
        )}
      </div>
    </AccessGate>
  );
}
