"use client";

import { showErrorToast } from "@/utils/toasters";
import { problemOf, type DownloadType, type QrCode } from "../api";
import { useDownloadQrCode } from "../hooks";

const FILES: { type: DownloadType; note: string; primary?: boolean }[] = [
  { type: "svg", note: "for printers · sharp at any size", primary: true },
  { type: "png", note: "3000 × 3000 px · posts and flyers" },
  { type: "pdf", note: "with print sizes · for print shops" },
];

/** The three files; send printers the SVG. */
export function Downloads({ code }: { code: Pick<QrCode, "id" | "slug"> }) {
  const download = useDownloadQrCode(code);
  return (
    <div className="w-full space-y-2">
      {FILES.map((file) => {
        const busy = download.isPending && download.variables === file.type;
        return (
          <button
            key={file.type}
            type="button"
            disabled={download.isPending}
            onClick={() =>
              download.mutate(file.type, {
                onError: (error) => showErrorToast({ message: "Couldn't download the file", description: problemOf(error).message }),
              })
            }
            className={`flex min-h-12 w-full flex-col items-start rounded-lg border px-4 py-2 text-left text-[14px] font-semibold disabled:opacity-60 ${
              file.primary ? "border-[#023E8A] bg-[#023E8A] text-white hover:bg-[#012A5E]" : "border-[#D0D5DD] bg-white text-[#181818] hover:bg-[#F9FAFB]"
            }`}
          >
            <span>{busy ? "Downloading…" : `Download ${file.type.toUpperCase()}`}</span>
            <span className="text-[12px] font-normal opacity-90">{file.note}</span>
          </button>
        );
      })}
      <p className="text-[12px] text-[#4E4F52]">Send printers the SVG. Print the code at least 2.5 cm wide (4 cm on clothing) and keep its white border.</p>
    </div>
  );
}
