import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Access } from "@/hooks/api/admin/access";
import { AccessGate } from "./AccessGate";

const access = vi.hoisted(() => ({ current: null as Access | null }));
vi.mock("@/hooks/api/admin/access", () => ({ useMyAccess: () => access.current }));

const can = (overrides: Partial<Access["can"]>, is_superuser = false): Access =>
  ({ is_superuser, permission_groups: [], can: { content: false, ...overrides } }) as Access;

const gate = () =>
  render(
    <AccessGate needs="content" area="QR codes">
      <p>QR page</p>
    </AccessGate>,
  );

describe("AccessGate", () => {
  it("waits while access is loading", () => {
    access.current = null;
    gate();
    expect(screen.queryByText("QR page")).not.toBeInTheDocument();
  });

  it("opens for the right role and for super admins", () => {
    access.current = can({ content: true });
    gate();
    expect(screen.getByText("QR page")).toBeInTheDocument();
  });

  it("opens for super admins", () => {
    access.current = can({}, true);
    gate();
    expect(screen.getByText("QR page")).toBeInTheDocument();
  });

  it("explains when the role doesn't include the area", () => {
    access.current = can({ reports: true });
    gate();
    expect(screen.getByRole("alert")).toHaveTextContent("You don't have access to QR codes");
    expect(screen.queryByText("QR page")).not.toBeInTheDocument();
  });
});
