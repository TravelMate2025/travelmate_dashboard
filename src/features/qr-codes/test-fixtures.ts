import { http, HttpResponse } from "msw";
import type { QrCode } from "./api";

/** Matches the QR codes API on any backend base (proxy or direct). */
export const qrPath = (rest = "") => new RegExp(`/v2/admin/qr-codes/${rest}(\\?.*)?$`);

export const CONFIG = { public_base: "https://travelmateglo.com", allowed_hosts: ["travelmateglo.com", "www.travelmateglo.com"] };

export const CODE: QrCode = {
  id: "8b5f3a5e-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  name: "Staff shirts Dec 2026",
  slug: "staff-shirts",
  short_link: "https://travelmateglo.com/q/staff-shirts",
  destination_url: "https://travelmateglo.com/",
  color: "blue",
  show_pin: true,
  is_active: true,
  scans_total: 12,
  scans_7d: 5,
  created_by: "Content Team",
  created_at: "2026-12-24T09:00:00Z",
  updated_at: "2026-12-24T09:00:00Z",
};

export const configHandler = http.get(qrPath("config/"), () => HttpResponse.json(CONFIG));
export const previewHandler = http.post(qrPath("preview/"), () =>
  new HttpResponse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>', { headers: { "Content-Type": "image/svg+xml" } }),
);
