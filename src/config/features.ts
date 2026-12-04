/**
 * Product switches, like the website's (travelmate_web src/config/features.ts)
 * and the backend's FEATURE_FLIGHTS: a product is off unless its variable is
 * "on". The live dashboard sets none, so staff don't see pages whose backend
 * addresses answer "not found" there. The testing dashboard sets them.
 *
 * Each variable is read in full (process.env.NEXT_PUBLIC_…) so Next.js builds
 * its value in.
 */
export const FEATURES = {
  flights: process.env.NEXT_PUBLIC_FEATURE_FLIGHTS === "on",
} as const;

export type Product = keyof typeof FEATURES;
