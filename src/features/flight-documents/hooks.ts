"use client";

import { useMutation } from "@tanstack/react-query";
import { documentsApi } from "./api";

export function useResendDocument(bookingId: string) {
  return useMutation({ mutationFn: (docId: number) => documentsApi.resend(bookingId, docId) });
}

export function useDownloadDocument(bookingId: string) {
  return useMutation({ mutationFn: (docId: number) => documentsApi.pdf(bookingId, docId) });
}
