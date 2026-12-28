import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/render";
import type { FlightDocument } from "./api";
import { DocumentsPanel } from "./components/DocumentsPanel";

const RECEIPT: FlightDocument = {
  id: 7, kind: "payment_receipt", title: "Payment receipt", number: "TM-R-2026-000008", amount: "111796.20", currency: "NGN",
  issuedAt: "2026-12-26T13:32:00Z", sent_at: "2026-12-26T13:32:05Z", sent_to: ["ada@example.com", "booker@example.com"], send_count: 1,
};

describe("DocumentsPanel", () => {
  it("shows who got each document, and resends it", async () => {
    let posted = false;
    server.use(
      http.post(/\/v2\/admin\/flights\/bookings\/b1\/documents\/7\/resend\/?$/, () => {
        posted = true;
        return HttpResponse.json({ result: "sent", airline_order: { documents: [{ ...RECEIPT, send_count: 2 }] } });
      })
    );
    const onResent = vi.fn();
    renderWithQuery(<DocumentsPanel bookingId="b1" reference="TMF8K2QX7P" documents={[RECEIPT]} canResend onResent={onResent} />);
    expect(screen.getByText("Payment receipt")).toBeInTheDocument();
    expect(screen.getByText(/TM-R-2026-000008 · 111796.20 NGN/)).toBeInTheDocument();
    expect(screen.getByText("ada@example.com, booker@example.com")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resend Payment receipt TM-R-2026-000008" }));
    await waitFor(() => expect(onResent).toHaveBeenCalledWith({ documents: [{ ...RECEIPT, send_count: 2 }] }));
    expect(posted).toBe(true);
  });

  it("flags one never sent, and shows no actions without Flights Operations", () => {
    renderWithQuery(
      <DocumentsPanel bookingId="b1" reference="R" documents={[{ ...RECEIPT, sent_at: null, sent_to: [], send_count: 0 }]} canResend={false} onResent={vi.fn()} />
    );
    expect(screen.getByText("Not sent: use Resend")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Resend/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Downloading and resending need a role with Flights Operations/)).toBeInTheDocument();
  });

  it("says when nothing has been sent yet", () => {
    renderWithQuery(<DocumentsPanel bookingId="b1" reference="R" documents={[]} canResend onResent={vi.fn()} />);
    expect(screen.getByText(/Nothing sent yet/)).toBeInTheDocument();
  });
});
