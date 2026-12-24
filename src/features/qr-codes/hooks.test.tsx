import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { qrKeys, useUpdateQrCode } from "./hooks";
import { CODE, qrPath } from "./test-fixtures";

describe("useUpdateQrCode", () => {
  it("updates the code's cache and marks every list stale", async () => {
    server.use(http.patch(qrPath(`${CODE.id}/`), () => HttpResponse.json({ ...CODE, is_active: false })));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const listKey = qrKeys.list({ q: "", page: 1 });
    client.setQueryData(listKey, { count: 1, next: null, previous: null, results: [CODE] });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

    const { result } = renderHook(() => useUpdateQrCode(CODE.id), { wrapper });
    await act(() => result.current.mutateAsync({ is_active: false }));

    await waitFor(() => expect(client.getQueryState(listKey)?.isInvalidated).toBe(true));
    expect(client.getQueryData<typeof CODE>(qrKeys.detail(CODE.id))?.is_active).toBe(false);
  });
});
