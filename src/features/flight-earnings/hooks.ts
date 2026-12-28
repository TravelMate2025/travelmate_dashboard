"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { earningsApi, type CostInput } from "./api";

export const earningsKeys = {
  consolidators: ["flights", "consolidators"] as const,
};

/** The one consolidator list (inactive ones too: an old booking may name one). */
export function useConsolidators() {
  return useQuery({ queryKey: earningsKeys.consolidators, queryFn: earningsApi.consolidators, staleTime: 5 * 60_000 });
}

export function useRecordCost(bookingId: string) {
  return useMutation({ mutationFn: (input: CostInput) => earningsApi.recordCost(bookingId, input) });
}
