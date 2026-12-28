"use client";

import { useMutation } from "@tanstack/react-query";
import { outsideRefundApi, type OutsideRefundInput } from "./api";

export function useRecordOutsideRefund(bookingId: string) {
  return useMutation({ mutationFn: (input: OutsideRefundInput) => outsideRefundApi.record(bookingId, input) });
}
