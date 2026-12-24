"use client";

import Link from "next/link";
import { AccessGate } from "@/components/shared/AccessGate";
import { QrCodeForm } from "@/features/qr-codes";

const detailHref = (id: string) => `/Dashboard/qr-codes/${id}`;

export default function NewQrCodePage() {
  return (
    <AccessGate needs="content" area="QR codes">
      <div className="space-y-5 p-4">
        <Link href="/Dashboard/qr-codes" className="inline-block text-[14px] font-semibold text-[#023E8A] hover:underline">
          ← All QR codes
        </Link>
        <h2 className="text-[16px] font-semibold text-[#181818] lg:text-[20px]">New QR code</h2>
        <QrCodeForm detailHref={detailHref} />
      </div>
    </AccessGate>
  );
}
