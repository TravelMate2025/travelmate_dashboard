"use client";

import Link from "next/link";
import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";
import { problemOf, type QrCode, type QrCodeChanges } from "../api";
import { useQrCode, useQrConfig, useUpdateQrCode } from "../hooks";
import { destinationChoices, destinationProblem, displayLink } from "../rules";
import { DestinationField } from "./DestinationField";
import { Downloads } from "./Downloads";
import { LookFields } from "./LookFields";
import { QrPreview } from "./QrPreview";
import { ScansChart } from "./ScansChart";

/** One code: preview and downloads, scans, where it goes, its look, on/off. */
export function QrCodeDetail({ id, listHref }: { id: string; listHref: string }) {
  const code = useQrCode(id);

  if (code.isError) {
    const notFound = (code.error as { response?: { status?: number } })?.response?.status === 404;
    return (
      <div role="alert" className="max-w-xl space-y-3 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-5 text-[14px] text-[#912018]">
        <p>{notFound ? "This QR code doesn't exist." : `Couldn't load the QR code. ${problemOf(code.error).message}`}</p>
        <div className="flex gap-2">
          {!notFound && <Button variant="outline" onClick={() => code.refetch()}>Try again</Button>}
          <Button asChild variant="outline"><Link href={listHref}>All QR codes</Link></Button>
        </div>
      </div>
    );
  }
  if (!code.data) return <Skeleton className="h-[560px] w-full max-w-6xl rounded-lg" />;
  return <Loaded code={code.data} listHref={listHref} />;
}

function Loaded({ code, listHref }: { code: QrCode; listHref: string }) {
  const update = useUpdateQrCode(code.id);
  const [confirmOff, setConfirmOff] = useState(false);

  const save = (changes: QrCodeChanges, done: string, onError?: (message: string, field: string | null) => void) =>
    update.mutate(changes, {
      onSuccess: () => showSuccessToast({ message: done }),
      onError: (error) => {
        const problem = problemOf(error);
        if (onError) onError(problem.message, problem.field);
        else showErrorToast({ message: "Couldn't save", description: problem.message });
      },
    });

  return (
    <div className="max-w-6xl space-y-5">
      <Link href={listHref} className="inline-block text-[14px] font-semibold text-[#023E8A] hover:underline">← All QR codes</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold text-[#181818]">{code.name}</h2>
          <p className="mt-1 text-[14px] text-[#4E4F52]">
            Made {format(new Date(code.created_at), "d MMM yyyy")}{code.created_by ? ` by ${code.created_by}` : ""} ·{" "}
            <span className="font-mono text-[#023E8A]">{displayLink(code.short_link)}</span>
          </p>
        </div>
        <div className="text-right">
          {code.is_active ? (
            <Button variant="outline" className="min-h-11 border-[#FECDCA] text-[#912018]" onClick={() => setConfirmOff(true)} disabled={update.isPending}>
              Switch off
            </Button>
          ) : (
            <Button className="min-h-11" onClick={() => save({ is_active: true }, "Switched on: scans count again")} disabled={update.isPending}>
              Switch on
            </Button>
          )}
          <p className="mt-1 max-w-[260px] text-[12px] text-[#4E4F52]">
            {code.is_active ? "A switched-off code sends people to the home page and stops counting." : "Switched off: scans go to the home page and aren't counted."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section className="flex flex-[0_1_340px] flex-col items-center gap-4 rounded-lg border border-[#EBECED] bg-white p-6">
          <QrPreview input={{ slug: code.slug, color: code.color, show_pin: code.show_pin }} label={`QR code for ${code.name}`} size={260} />
          <Downloads code={code} />
        </section>
        <div className="min-w-0 flex-[1_1_440px] space-y-5">
          <ScansChart id={code.id} />
          <DestinationEditor code={code} saving={update.isPending} save={save} />
          <LookEditor code={code} saving={update.isPending} save={save} />
        </div>
      </div>

      <Dialog open={confirmOff} onOpenChange={setConfirmOff}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Switch off {code.name}?</DialogTitle>
            <DialogDescription>
              Anyone who scans it (including printed copies) will go to the home page, and scans stop counting. You can switch it on again at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOff(false)}>Keep it on</Button>
            <Button
              className="bg-[#B42318] hover:bg-[#912018]"
              disabled={update.isPending}
              onClick={() => {
                setConfirmOff(false);
                save({ is_active: false }, "Switched off");
              }}
            >
              Switch off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type Save = (changes: QrCodeChanges, done: string, onError?: (message: string, field: string | null) => void) => void;

function DestinationEditor({ code, saving, save }: { code: QrCode; saving: boolean; save: Save }) {
  const config = useQrConfig();
  const [value, setValue] = useState(code.destination_url);
  const [error, setError] = useState<string | null>(null);
  const changed = value !== code.destination_url;
  const label = config.data ? destinationChoices(config.data.public_base).find((c) => c.url === value)?.label : undefined;

  return (
    <section className="space-y-3 rounded-lg border border-[#EBECED] bg-white p-6">
      <h2 className="text-[17px] font-semibold text-[#181818]">Where it goes</h2>
      {config.data ? (
        <>
          <DestinationField
            value={value}
            onChange={(url) => {
              setValue(url);
              setError(null);
            }}
            publicBase={config.data.public_base}
            error={error}
            disabled={saving}
            hint="Change it any time. Codes already printed follow straight away."
            hideLabel
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="min-h-11"
              disabled={!changed || saving}
              onClick={() => {
                const problem = destinationProblem(value, config.data.allowed_hosts);
                if (problem) return setError(problem);
                save({ destination_url: value }, `Saved. Printed codes now open ${label ?? displayLink(value)}.`, (message) => setError(message));
              }}
            >
              Save
            </Button>
            {changed && <span className="text-[13px] text-[#4E4F52]">Printed codes will open {label ?? displayLink(value)} once you save.</span>}
          </div>
        </>
      ) : (
        <Skeleton className="h-28 w-full" />
      )}
    </section>
  );
}

function LookEditor({ code, saving, save }: { code: QrCode; saving: boolean; save: Save }) {
  return (
    <section className="space-y-3 rounded-lg border border-[#EBECED] bg-white p-6">
      <div>
        <h2 className="text-[17px] font-semibold text-[#181818]">Look</h2>
        <p className="mt-0.5 text-[13px] text-[#4E4F52]">Changes new downloads only. Codes already printed keep working whatever they look like.</p>
      </div>
      <LookFields
        color={code.color}
        showPin={code.show_pin}
        disabled={saving}
        onColor={(color) => color !== code.color && save({ color }, "Colour saved. Download the files again to use it.")}
        onShowPin={(show_pin) => save({ show_pin }, show_pin ? "Pin added. Download the files again to use it." : "Pin removed. Download the files again to use it.")}
      />
    </section>
  );
}
