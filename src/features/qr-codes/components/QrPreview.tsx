"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { PreviewInput } from "../api";
import { useQrPreview } from "../hooks";

/** The code exactly as it will print (drawn by the backend, nothing saved). */
export function QrPreview({ input, size = 240, label }: { input: PreviewInput; size?: number; label: string }) {
  const preview = useQrPreview(input);
  if (preview.isError) {
    return (
      <div style={{ width: size, height: size }} className="flex items-center justify-center rounded-lg border border-dashed border-[#D0D5DD] p-4 text-center text-[13px] text-[#4E4F52]">
        Couldn&apos;t draw the preview. The code itself isn&apos;t affected.
      </div>
    );
  }
  if (!preview.data) return <Skeleton style={{ width: size, height: size }} className="rounded-lg" />;
  return (
    // An SVG drawn by our backend, shown as an image (not inserted as HTML)
    <img
      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(preview.data)}`}
      alt={label}
      width={size}
      height={size}
      className={`rounded-lg transition-opacity ${preview.isFetching ? "opacity-60" : ""}`}
    />
  );
}
