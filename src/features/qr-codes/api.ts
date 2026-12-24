import axios from "axios";
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";

// Backend /api/v2/admin/qr-codes/ (qr_codes_plan.md Q1). Field names mirror the API.

export type QrColor = "blue" | "black" | "orange";
export type DownloadType = "svg" | "png" | "pdf";

export type QrCode = {
  id: string;
  name: string;
  slug: string;
  short_link: string;
  destination_url: string;
  color: QrColor;
  show_pin: boolean;
  is_active: boolean;
  scans_total: number;
  scans_7d: number;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type QrCodeInput = {
  name: string;
  slug: string;
  destination_url: string;
  color: QrColor;
  show_pin: boolean;
};

export type QrCodeChanges = Partial<Omit<QrCodeInput, "slug"> & { is_active: boolean }>;

export type ScanSeries = {
  days: number;
  series: { date: string; scans: number }[];
  total: number;
  today: number;
  in_period: number;
};

/** Where short links point and which sites codes may open, for this backend. */
export type QrConfig = { public_base: string; allowed_hosts: string[] };

export type PreviewInput = { slug: string; color: QrColor; show_pin: boolean };

const base = () => env.api.qrCodes;

export const qrCodesApi = {
  config: async () => (await instance.get<QrConfig>(`${base()}config/`)).data,
  list: async (params: { q?: string; page?: number }) =>
    (await instance.get<Page<QrCode>>(base(), { params: { q: params.q || undefined, page: params.page || undefined } })).data,
  get: async (id: string) => (await instance.get<QrCode>(`${base()}${id}/`)).data,
  create: async (input: QrCodeInput) => (await instance.post<QrCode>(base(), input)).data,
  update: async (id: string, changes: QrCodeChanges) => (await instance.patch<QrCode>(`${base()}${id}/`, changes)).data,
  scans: async (id: string, days: number) =>
    (await instance.get<ScanSeries>(`${base()}${id}/scans/`, { params: { days } })).data,
  /** An SVG of the code as it would print; nothing is saved. */
  preview: async (input: PreviewInput) =>
    (await instance.post<string>(`${base()}preview/`, input, { responseType: "text" })).data,
  download: async (id: string, type: DownloadType) =>
    (await instance.get<Blob>(`${base()}${id}/download/`, { params: { type }, responseType: "blob" })).data,
};

/** A field the backend rejected, and its message for staff. */
export type ApiProblem = { field: string | null; message: string };

const FALLBACK = "Something went wrong. Please try again.";

export function problemOf(error: unknown): ApiProblem {
  if (axios.isAxiosError(error)) {
    if (!error.response) return { field: null, message: "Couldn't reach the server. Check your connection and try again." };
    const data = error.response.data as Record<string, unknown> | undefined;
    if (data && typeof data.message === "string") {
      return { field: typeof data.field === "string" ? data.field : null, message: data.message };
    }
    if (data && typeof data.detail === "string") return { field: null, message: data.detail };
    if (data && typeof data === "object") {
      const [field, value] = Object.entries(data)[0] ?? [];
      if (field && Array.isArray(value) && typeof value[0] === "string") return { field, message: value[0] };
    }
  }
  return { field: null, message: FALLBACK };
}
