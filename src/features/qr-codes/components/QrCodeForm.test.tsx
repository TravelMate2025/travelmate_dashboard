import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/render";
import { CODE, configHandler, previewHandler, qrPath } from "../test-fixtures";
import { QrCodeForm } from "./QrCodeForm";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/utils/toasters", () => ({ showSuccessToast: vi.fn(), showErrorToast: vi.fn() }));

const detailHref = (id: string) => `/Dashboard/qr-codes/${id}`;

describe("QrCodeForm", () => {
  beforeEach(() => {
    push.mockReset();
    server.use(configHandler, previewHandler);
  });

  it("suggests the short link from the name and creates the code", async () => {
    let sent: unknown;
    server.use(
      http.post(qrPath(), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(CODE, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<QrCodeForm detailHref={detailHref} />);

    await user.type(await screen.findByLabelText("Name"), "Staff shirts");
    expect(screen.getByLabelText("Short link")).toHaveValue("staff-shirts");
    await user.click(screen.getByRole("button", { name: "Flights" }));
    await user.click(screen.getByRole("button", { name: "Create QR code" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith(`/Dashboard/qr-codes/${CODE.id}`));
    expect(sent).toEqual({
      name: "Staff shirts",
      slug: "staff-shirts",
      destination_url: "https://travelmateglo.com/?tab=flights",
      color: "blue",
      show_pin: true,
    });
  });

  it("shows the short-link rule before sending anything", async () => {
    const created = vi.fn();
    server.use(http.post(qrPath(), () => (created(), HttpResponse.json(CODE, { status: 201 }))));
    const user = userEvent.setup();
    renderWithQuery(<QrCodeForm detailHref={detailHref} />);

    await user.type(await screen.findByLabelText("Name"), "Shirts");
    const slug = screen.getByLabelText("Short link");
    await user.clear(slug);
    await user.type(slug, "a--b");
    await user.click(screen.getByRole("button", { name: "Create QR code" }));

    expect(await screen.findByText(/3 to 40 lower-case letters/)).toBeInTheDocument();
    expect(slug).toHaveAttribute("aria-invalid", "true");
    expect(created).not.toHaveBeenCalled();
  });

  it("shows the backend's message next to the field it names", async () => {
    server.use(
      http.post(qrPath(), () =>
        HttpResponse.json({ code: "INVALID", field: "slug", message: "That short link is already used by another code." }, { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    renderWithQuery(<QrCodeForm detailHref={detailHref} />);

    await user.type(await screen.findByLabelText("Name"), "Staff shirts");
    await user.click(screen.getByRole("button", { name: "Create QR code" }));

    expect(await screen.findByText("That short link is already used by another code.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
