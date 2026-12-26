import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import MarkTicketedDialog from "@/components/pages/flights-ticketing-queue/MarkTicketedDialog";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/render";
import { RecordCostDialog } from "./components/RecordCostDialog";

const CONSOLIDATORS = http.get(/\/v2\/admin\/flights\/consolidators\/?(\?.*)?$/, () =>
  HttpResponse.json([{ id: 3, name: "Lagos Consolidator", system: "other", contact: "", office_id: "", notes: "", is_active: true, updated_at: "" }])
);

const fill = async (amount = "138000") => {
  await screen.findByRole("option", { name: "Lagos Consolidator" });
  fireEvent.change(screen.getByLabelText("Consolidator"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Amount we paid"), { target: { value: amount } });
};

describe("Enter ticket numbers", () => {
  it("needs the cost with the last ticket, and sends it with the numbers", async () => {
    let body: unknown = null;
    server.use(
      CONSOLIDATORS,
      http.post(/\/bookings\/b1\/mark-ticketed\/?$/, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ result: "ticketed", airline_order: {} });
      })
    );
    const onSaved = vi.fn();
    renderWithQuery(<MarkTicketedDialog open onOpenChange={vi.fn()} bookingId="b1" reference="TMFNWEY56A" travelerIds={["1"]} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText("Traveller 1"), { target: { value: "5703986677272" } });
    expect(screen.getByText(/Required: this completes the tickets/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save ticket numbers" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose the consolidator that issued the ticket.");
    expect(body).toBeNull(); // nothing sent

    await fill();
    fireEvent.click(screen.getByRole("button", { name: "Save ticket numbers" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(body).toEqual({
      tickets: [{ travelerId: "1", number: "5703986677272" }],
      consolidator_id: 3, consolidator_cost: "138000", consolidator_cost_currency: "NGN",
    });
  });

  it("lets staff save some tickets now and the cost with the last", async () => {
    server.use(CONSOLIDATORS, http.post(/\/bookings\/b1\/mark-ticketed\/?$/, () => HttpResponse.json({ result: "partial", airline_order: {} })));
    const onSaved = vi.fn();
    renderWithQuery(<MarkTicketedDialog open onOpenChange={vi.fn()} bookingId="b1" reference="R" travelerIds={["1", "2"]} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText("Traveller 1"), { target: { value: "5703986677272" } });
    expect(screen.getByText(/Needed with the last ticket/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save ticket numbers" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });
});

describe("Record cost (Cost to record tab)", () => {
  it("saves who issued the ticket and what we paid", async () => {
    let body: unknown = null;
    server.use(
      CONSOLIDATORS,
      http.post(/\/bookings\/b1\/consolidator-cost\/?$/, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ result: "recorded", airline_order: {} });
      })
    );
    const onSaved = vi.fn();
    renderWithQuery(<RecordCostDialog bookingId="b1" reference="TMFNWEY56A" onOpenChange={vi.fn()} onSaved={onSaved} />);
    await fill("138,000");
    fireEvent.click(screen.getByRole("button", { name: "Save cost" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(body).toEqual({ consolidator_id: 3, amount: "138000", currency: "NGN" });
  });
});
