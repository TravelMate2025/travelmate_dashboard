import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/render";
import type { Earnings } from "./api";
import { EarningsPanel } from "./components/EarningsPanel";
import { costProblem, toCostInput } from "./cost";

const NOT_RECORDED: Earnings = {
  currency: "NGN", customer_paid: "139215.59", refunded: "0.00", flutterwave_fee: "232.13", consolidator_cost: null,
  markup: "4054.82", we_kept: null, status: "cost_not_recorded", issuing_consolidator: null, cost_entered: null,
  recorded_by: null, recorded_at: null,
};
const RECORDED: Earnings = {
  ...NOT_RECORDED, consolidator_cost: "138000.00", we_kept: "983.46", status: "recorded",
  issuing_consolidator: { id: 3, name: "Lagos Consolidator" }, cost_entered: { amount: "138000.00", currency: "NGN" },
  recorded_by: "ops@example.com", recorded_at: "2026-12-26T09:00:00Z",
};

describe("cost input", () => {
  it("is optional when marking ticketed, but both or neither", () => {
    expect(costProblem({ consolidatorId: "", amount: "", currency: "NGN" }, false)).toBeNull();
    expect(costProblem({ consolidatorId: "3", amount: "", currency: "NGN" }, false)).toMatch(/amount/);
    expect(costProblem({ consolidatorId: "", amount: "138000", currency: "NGN" }, false)).toMatch(/consolidator/);
    expect(costProblem({ consolidatorId: "", amount: "", currency: "NGN" }, true)).toMatch(/consolidator/);
  });

  it("sends the amount without thousands separators", () => {
    expect(toCostInput({ consolidatorId: "3", amount: "138,000", currency: "NGN" })).toEqual({ consolidator_id: 3, amount: "138000", currency: "NGN" });
  });
});

describe("EarningsPanel", () => {
  it("says the earnings aren't worked out until the cost is recorded", () => {
    renderWithQuery(<EarningsPanel bookingId="b1" earnings={NOT_RECORDED} canEdit onSaved={vi.fn()} />);
    expect(screen.getByText("Not worked out yet")).toBeInTheDocument();
    expect(screen.getByText(/isn't in "What we earned"/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record the consolidator cost" })).toBeInTheDocument();
  });

  it("shows what we kept after the consolidator and Flutterwave", () => {
    renderWithQuery(<EarningsPanel bookingId="b1" earnings={RECORDED} canEdit={false} onSaved={vi.fn()} />);
    expect(screen.getByText("Paid to Lagos Consolidator")).toBeInTheDocument();
    expect(screen.getByText("₦983.46")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /consolidator cost/ })).not.toBeInTheDocument(); // no Flights Operations
  });

  it("records the cost and hands back the new figures", async () => {
    server.use(
      http.get(/\/v2\/admin\/flights\/consolidators\/?(\?.*)?$/, () =>
        HttpResponse.json([{ id: 3, name: "Lagos Consolidator", system: "other", contact: "", office_id: "", notes: "", is_active: true, updated_at: "" }])
      ),
      http.post(/\/v2\/admin\/flights\/bookings\/b1\/consolidator-cost\/?$/, async ({ request }) => {
        expect(await request.json()).toEqual({ consolidator_id: 3, amount: "138000", currency: "NGN" });
        return HttpResponse.json({ result: "recorded", airline_order: { earnings: RECORDED } });
      })
    );
    const onSaved = vi.fn();
    renderWithQuery(<EarningsPanel bookingId="b1" earnings={NOT_RECORDED} canEdit onSaved={onSaved} />);
    fireEvent.click(screen.getByRole("button", { name: "Record the consolidator cost" }));
    await screen.findByRole("option", { name: "Lagos Consolidator" });
    fireEvent.change(screen.getByLabelText("Consolidator"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Amount we paid"), { target: { value: "138000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save cost" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ earnings: RECORDED }));
  });
});
