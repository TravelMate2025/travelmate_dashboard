import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/render";
import { CODE, qrPath } from "../test-fixtures";
import { QrCodeList } from "./QrCodeList";

const props = { newHref: "/Dashboard/qr-codes/new", detailHref: (id: string) => `/Dashboard/qr-codes/${id}` };
const page = (results: unknown[]) => ({ count: results.length, next: null, previous: null, results });

describe("QrCodeList", () => {
  it("explains what to do when there are no codes", async () => {
    server.use(http.get(qrPath(), () => HttpResponse.json(page([]))));
    renderWithQuery(<QrCodeList {...props} />);
    expect(await screen.findByText("No QR codes yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Make your first QR code" })).toHaveAttribute("href", props.newHref);
  });

  it("lists codes with their short link, destination and scans", async () => {
    server.use(http.get(qrPath(), () => HttpResponse.json(page([CODE, { ...CODE, id: "x", name: "Old banner", is_active: false }]))));
    renderWithQuery(<QrCodeList {...props} />);
    const link = await screen.findByRole("link", { name: "Staff shirts Dec 2026" });
    expect(link).toHaveAttribute("href", `/Dashboard/qr-codes/${CODE.id}`);
    expect(screen.getAllByText("travelmateglo.com/q/staff-shirts")).toHaveLength(2);
    expect(screen.getAllByText("12")).toHaveLength(2);
    expect(screen.getAllByText("5 in the last 7 days")).toHaveLength(2);
    expect(screen.getByText("Switched off")).toBeInTheDocument();
  });

  it("shows an error with a way to try again", async () => {
    let calls = 0;
    server.use(
      http.get(qrPath(), () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json({ detail: "Server error" }, { status: 500 }) : HttpResponse.json(page([CODE]));
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<QrCodeList {...props} />);
    expect(await screen.findByText(/Couldn't load the QR codes/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "Staff shirts Dec 2026" })).toBeInTheDocument();
  });
});
