import type { QrColor } from "./api";

// The backend checks all of this again (core/applications/qr_codes/services.py);
// the form checks first so staff see the problem before sending.

export const SLUG_RULE = /^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/;
const RESERVED = new Set(["admin", "api", "q", "new", "static", "media", "www", "travelmate", "login", "help", "test"]);

export const COLORS: { value: QrColor; label: string; hex: string }[] = [
  { value: "blue", label: "TravelMate blue", hex: "#023E8A" },
  { value: "black", label: "Black", hex: "#0B1B33" },
  { value: "orange", label: "TravelMate orange", hex: "#D9530B" },
];

/** A short link suggested from the name: "Staff shirts Dec 2026" → "staff-shirts-dec-2026". */
export function slugFrom(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export function slugProblem(slug: string): string | null {
  if (!SLUG_RULE.test(slug) || slug.includes("--")) {
    return "Use 3 to 40 lower-case letters, numbers and single hyphens, like staff-shirts.";
  }
  if (RESERVED.has(slug)) return "That short link is reserved. Choose another.";
  return null;
}

export function destinationProblem(url: string, allowedHosts: string[]): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "Use a full https:// address, like https://travelmateglo.com/.";
  }
  if (parsed.protocol !== "https:") return "Use a full https:// address, like https://travelmateglo.com/.";
  if (allowedHosts.length && !allowedHosts.includes(parsed.hostname.toLowerCase())) {
    return `QR codes can only open pages on ${allowedHosts.join(", ")}.`;
  }
  return null;
}

/** Quick picks for where a code goes, on this environment's website. */
export function destinationChoices(publicBase: string) {
  const site = publicBase.replace(/\/+$/, "");
  return [
    { label: "Home page", url: `${site}/` },
    { label: "Flights", url: `${site}/?tab=flights` },
    { label: "Stays", url: `${site}/?tab=stays` },
  ];
}

/** "https://travelmateglo.com/q/staff-shirts" → "travelmateglo.com/q/staff-shirts" */
export function displayLink(url: string): string {
  return url.replace(/^https?:\/\//, "");
}
