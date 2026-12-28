import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/render";
import { RecordOutsideRefundDialog } from "./components/RecordOutsideRefundDialog";
import { outsideRefundProblems } from "./rules";

const open = (onSaved = vi.fn()) =>
  renderWithQuery(
    <RecordOutsideRefundDialog bookingId="b1" reference="TMF6Q2GA7M" paid="139699.16" currency="NGN" settled="139489.61"
      onOpenChange={vi.fn()} onSaved={onSaved} />
  );

describe("outside refund rules", () => {
  it("checks the amount and the day", () => {
    const ok = { amount: "139489.61", refunded_on: "2026-12-27", method: "bank_transfer" as const, reference: "", note: "", send_receipt: true };
    expect(outsideRefundProblems(ok, 139699.16, "2026-12-28")).toEqual({});
    expect(outsideRefundProblems({ ...ok, amount: "200000" }, 139699.16, "2026-12-28")).toHaveProperty("amount");
    expect(outsideRefundProblems({ ...ok, amount: "" }, 139699.16, "2026-12-28")).toHaveProperty("amount");
    expect(outsideRefundProblems({ ...ok, refunded_on: "2026-12-29" }, 139699.16, "2026-12-28")).toHaveProperty("refunded_on");
  });
});

describe("RecordOutsideRefundDialog", () => {
  it("asks for the details, says exactly what will be recorded, then records it", async () => {
    let body: unknown = null;
    server.use(
      http.post(/\/bookings\/b1\/record-outside-refund\/?$/, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ result: "recorded", airline_order: {} });
      })
    );
    const onSaved = vi.fn();
    open(onSaved);
    expect(screen.getByText(/No money is sent from here/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Amount you paid back/), { target: { value: "139,489.61" } });
    fireEvent.change(screen.getByLabelText("Reference (optional)"), { target: { value: "GTB-77812" } });
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(screen.getByText(/NGN 139,489.61/)).toBeInTheDocument();
    expect(screen.getByText(/as refunded by/)).toHaveTextContent("bank transfer");
    expect(body).toBeNull(); // nothing sent before the confirmation
    fireEvent.click(screen.getByRole("button", { name: "Record refund" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(body).toMatchObject({ amount: "139489.61", method: "bank_transfer", reference: "GTB-77812", send_receipt: true });
  });

  it("won't go on with more than the customer paid", () => {
    open();
    fireEvent.change(screen.getByLabelText(/Amount you paid back/), { target: { value: "150000" } });
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(screen.getByText("That's more than the customer paid.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record refund" })).not.toBeInTheDocument();
  });
});
