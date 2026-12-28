"use client";

import { useState } from "react";
import { pricingErrorMessage } from "@/hooks/api/pricing";
import { showSuccessToast } from "@/utils/toasters";
import type { FlightDocument } from "../api";
import { useDownloadDocument, useResendDocument } from "../hooks";

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null;

const fileName = (doc: FlightDocument, reference: string) =>
  doc.kind === "eticket"
    ? `TravelMate-e-ticket-${reference}.pdf`
    : `TravelMate-${doc.kind === "refund_receipt" ? "refund-receipt" : "receipt"}-${doc.number ?? reference}.pdf`;

const button = "border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5 text-[13px] disabled:opacity-50";

/**
 * Receipts and the e-ticket confirmation this booking's customer was emailed
 * (flights_plan.md "Branded receipts and e-tickets"): who got each and when,
 * the PDF as they got it, and Resend for Flights Operations.
 */
export const DocumentsPanel = ({
  bookingId,
  reference,
  documents,
  canResend,
  onResent,
}: {
  bookingId: string;
  reference: string;
  documents: FlightDocument[];
  canResend: boolean;
  onResent: (airlineOrder: unknown) => void;
}) => {
  const resend = useResendDocument(bookingId);
  const download = useDownloadDocument(bookingId);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const doResend = (doc: FlightDocument) => {
    setBusy(`resend-${doc.id}`);
    setError(null);
    resend.mutate(doc.id, {
      onSuccess: (res) => {
        showSuccessToast({ message: `${doc.title} sent again` });
        onResent(res.airline_order);
      },
      onError: (err) => setError(pricingErrorMessage(err, "This needs a role with Flights Operations. Ask a super admin.")),
      onSettled: () => setBusy(null),
    });
  };

  const doDownload = (doc: FlightDocument) => {
    setBusy(`pdf-${doc.id}`);
    setError(null);
    download.mutate(doc.id, {
      onSuccess: (pdf) => {
        const url = URL.createObjectURL(pdf);
        const link = Object.assign(document.createElement("a"), { href: url, download: fileName(doc, reference) });
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      onError: (err) => setError(pricingErrorMessage(err, "This needs a role with Flights Operations. Ask a super admin.")),
      onSettled: () => setBusy(null),
    });
  };

  return (
    <section aria-labelledby="documents-h" className="space-y-2">
      <h3 id="documents-h" className="text-[14px] font-semibold text-[#181818]">Receipts and tickets sent</h3>
      <p className="text-[12px] text-[#4E4F52]">
        The branded emails the customer got, each with its PDF: the payment receipt when they paid, the e-ticket confirmation when
        ticketed (sent again, updated, if the airline changes the times), and a refund receipt when a refund goes out. They go to the
        account holder and the booking&apos;s contact email. Resend emails the same document again.
      </p>
      {documents.length === 0 ? (
        <p className="text-[13px] text-[#4E4F52]">Nothing sent yet: the receipt is sent once the customer pays.</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="bg-[#F7F9FC] text-left">
              <tr>
                <th className="px-3 py-2">Document</th>
                <th className="px-3 py-2">Sent</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-2">
                    <div className="font-[600]">{doc.title}</div>
                    <div className="text-[#4E4F52]">
                      {[doc.number, doc.amount && doc.currency ? `${doc.amount} ${doc.currency}` : null, `issued ${when(doc.issuedAt)}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {doc.sent_at ? (
                      <>
                        <div>
                          {when(doc.sent_at)}
                          {doc.send_count > 1 ? ` · ${doc.send_count} times` : ""}
                        </div>
                        <div className="text-[#4E4F52] break-all">{doc.sent_to.join(", ")}</div>
                      </>
                    ) : (
                      <span className="text-red-600">Not sent: use Resend</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {canResend ? (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={button} disabled={busy !== null} onClick={() => doDownload(doc)}
                          aria-label={`Download ${doc.title}${doc.number ? ` ${doc.number}` : ""} (PDF)`}>
                          {busy === `pdf-${doc.id}` ? "Downloading…" : "Download PDF"}
                        </button>
                        <button type="button" className={button} disabled={busy !== null} onClick={() => doResend(doc)}
                          aria-label={`Resend ${doc.title}${doc.number ? ` ${doc.number}` : ""}`}>
                          {busy === `resend-${doc.id}` ? "Sending…" : "Resend"}
                        </button>
                      </div>
                    ) : (
                      <span className="text-[#4E4F52]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!canResend && documents.length > 0 && (
        <p className="text-[12px] text-[#4E4F52]">Downloading and resending need a role with Flights Operations.</p>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-red-600">
          {error}
        </p>
      )}
    </section>
  );
};
