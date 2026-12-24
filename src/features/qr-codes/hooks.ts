"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { qrCodesApi, type DownloadType, type PreviewInput, type QrCode, type QrCodeChanges, type QrCodeInput } from "./api";

export const qrKeys = {
  all: ["qr-codes"] as const,
  config: () => [...qrKeys.all, "config"] as const,
  list: (params: { q: string; page: number }) => [...qrKeys.all, "list", params] as const,
  detail: (id: string) => [...qrKeys.all, "detail", id] as const,
  scans: (id: string, days: number) => [...qrKeys.all, "scans", id, days] as const,
  preview: (input: PreviewInput) => [...qrKeys.all, "preview", input] as const,
};

export function useQrConfig() {
  return useQuery({ queryKey: qrKeys.config(), queryFn: qrCodesApi.config, staleTime: Infinity });
}

export function useQrCodes(params: { q: string; page: number }) {
  return useQuery({
    queryKey: qrKeys.list(params),
    queryFn: () => qrCodesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useQrCode(id: string) {
  return useQuery({ queryKey: qrKeys.detail(id), queryFn: () => qrCodesApi.get(id), enabled: Boolean(id) });
}

export function useQrScans(id: string, days: number) {
  return useQuery({
    queryKey: qrKeys.scans(id, days),
    queryFn: () => qrCodesApi.scans(id, days),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });
}

export function useCreateQrCode() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: QrCodeInput) => qrCodesApi.create(input),
    onSuccess: (code) => {
      client.setQueryData(qrKeys.detail(code.id), code);
      client.invalidateQueries({ queryKey: [...qrKeys.all, "list"] });
    },
  });
}

export function useUpdateQrCode(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: QrCodeChanges) => qrCodesApi.update(id, changes),
    onSuccess: (code: QrCode) => {
      client.setQueryData(qrKeys.detail(id), code);
      client.invalidateQueries({ queryKey: [...qrKeys.all, "list"] });
    },
  });
}

/** Live preview: waits until the inputs stop changing for 300 ms. */
export function useQrPreview(input: PreviewInput) {
  const settled = useDebouncedValue(input, 300);
  return useQuery({
    queryKey: qrKeys.preview(settled),
    queryFn: () => qrCodesApi.preview(settled),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
}

/** Downloads one file and hands it to the browser as `<slug>-qr.<type>`. */
export function useDownloadQrCode(code: Pick<QrCode, "id" | "slug">) {
  return useMutation({
    mutationFn: async (type: DownloadType) => {
      const blob = await qrCodesApi.download(code.id, type);
      saveFile(blob, `${code.slug}-qr.${type}`);
      return type;
    },
  });
}

function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function useDebouncedValue<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  const key = JSON.stringify(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- compare by value, not identity
  }, [key, ms]);
  return settled;
}
