"use client";

import { AccessGate } from "@/components/shared/AccessGate";
import { QrCodeList } from "@/features/qr-codes";

const detailHref = (id: string) => `/Dashboard/qr-codes/${id}`;

/** QR codes (backend qr_codes_plan.md): super admins and Content Management. */
export default function QrCodesPage() {
  return (
    <AccessGate needs="content" area="QR codes">
      <div className="space-y-5 p-4">
        <div className="max-w-3xl">
          <p className="text-[14px] text-[#4E4F52]">
            Make QR codes for shirts, flyers and banners. Each one opens a short TravelMate link, so every scan is counted and
            you can change where it goes after printing. Super admins and Content Management can use this page.
          </p>
        </div>
        <QrCodeList newHref="/Dashboard/qr-codes/new" detailHref={detailHref} />
      </div>
    </AccessGate>
  );
}
