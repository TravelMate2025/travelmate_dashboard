"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { showSuccessToast } from "@/utils/toasters";
import { problemOf, type QrColor } from "../api";
import { useCreateQrCode, useQrConfig } from "../hooks";
import { destinationChoices, destinationProblem, displayLink, slugFrom, slugProblem } from "../rules";
import { DestinationField } from "./DestinationField";
import { LookFields } from "./LookFields";
import { QrPreview } from "./QrPreview";

type Errors = Partial<Record<"name" | "slug" | "destination_url" | "form", string>>;

/** New QR code: name, where it goes, short link, look; live preview beside it. */
export function QrCodeForm({ detailHref }: { detailHref: (id: string) => string }) {
  const router = useRouter();
  const config = useQrConfig();
  const create = useCreateQrCode();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [destination, setDestination] = useState<string | null>(null);
  const [color, setColor] = useState<QrColor>("blue");
  const [showPin, setShowPin] = useState(true);
  const [errors, setErrors] = useState<Errors>({});

  if (config.isError) {
    return (
      <div role="alert" className="max-w-xl space-y-3 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-5 text-[14px] text-[#912018]">
        <p>Couldn&apos;t load the QR code settings. {problemOf(config.error).message}</p>
        <Button variant="outline" onClick={() => config.refetch()}>Try again</Button>
      </div>
    );
  }
  if (!config.data) return <Skeleton className="h-[520px] w-full max-w-5xl rounded-lg" />;

  const publicBase = config.data.public_base;
  const destinationUrl = destination ?? destinationChoices(publicBase)[0].url;
  const shownSlug = slugEdited ? slug : slugFrom(name);

  const onName = (value: string) => {
    setName(value);
    setErrors((e) => ({ ...e, name: undefined, ...(slugEdited ? {} : { slug: undefined }) }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: Errors = {
      name: name.trim() ? undefined : "Give the code a name, like Staff shirts Dec 2026.",
      slug: slugProblem(shownSlug) ?? undefined,
      destination_url: destinationProblem(destinationUrl, config.data.allowed_hosts) ?? undefined,
    };
    setErrors(found);
    if (found.name || found.slug || found.destination_url) return;
    create.mutate(
      { name: name.trim(), slug: shownSlug, destination_url: destinationUrl, color, show_pin: showPin },
      {
        onSuccess: (code) => {
          showSuccessToast({ message: "QR code made", description: "Download it for the printer on the next page." });
          router.push(detailHref(code.id));
        },
        onError: (error) => {
          const problem = problemOf(error);
          const field = problem.field === "slug" || problem.field === "name" || problem.field === "destination_url" ? problem.field : "form";
          setErrors({ [field]: problem.message });
        },
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="flex max-w-5xl flex-wrap items-start gap-5">
      <section className="min-w-0 flex-[1_1_420px] space-y-5 rounded-lg border border-[#EBECED] bg-white p-6">
        <div className="space-y-1.5">
          <label htmlFor="qr-name" className="block text-[13px] font-semibold text-[#181818]">Name</label>
          <Input
            id="qr-name"
            value={name}
            onChange={(e) => onName(e.target.value)}
            placeholder="Staff shirts Dec 2026"
            maxLength={120}
            aria-invalid={Boolean(errors.name)}
            aria-describedby="qr-name-hint"
          />
          <p id="qr-name-hint" className={`text-[12px] ${errors.name ? "text-[#B42318]" : "text-[#4E4F52]"}`}>
            {errors.name || "Only staff see this. Say where it's printed."}
          </p>
        </div>

        <DestinationField
          value={destinationUrl}
          onChange={(url) => {
            setDestination(url);
            setErrors((e) => ({ ...e, destination_url: undefined }));
          }}
          publicBase={publicBase}
          error={errors.destination_url}
          hint="Any page on our website. You can change it later, even after printing."
        />

        <div className="space-y-1.5">
          <label htmlFor="qr-slug" className="block text-[13px] font-semibold text-[#181818]">Short link</label>
          <div className={`flex overflow-hidden rounded-md border ${errors.slug ? "border-[#B42318]" : "border-[#D0D5DD]"}`}>
            <span className="whitespace-nowrap border-r border-[#D0D5DD] bg-[#F9FAFB] px-3 py-2 font-mono text-[13px] text-[#4E4F52]">
              {displayLink(publicBase)}/q/
            </span>
            <input
              id="qr-slug"
              value={shownSlug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase());
                setSlugEdited(true);
                setErrors((x) => ({ ...x, slug: undefined }));
              }}
              maxLength={40}
              spellCheck={false}
              aria-invalid={Boolean(errors.slug)}
              aria-describedby="qr-slug-hint"
              className="min-w-0 flex-1 px-3 py-2 font-mono text-[14px] outline-none"
            />
          </div>
          <p id="qr-slug-hint" className={`text-[12px] ${errors.slug ? "text-[#B42318]" : "text-[#4E4F52]"}`}>
            {errors.slug || "This is what the code opens. It can't change once the code is made (it may be printed), so keep it short."}
          </p>
        </div>

        <LookFields color={color} showPin={showPin} onColor={setColor} onShowPin={setShowPin} />

        {errors.form && (
          <p role="alert" className="rounded-md bg-[#FEF3F2] px-3 py-2 text-[13px] text-[#912018]">{errors.form}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={create.isPending} className="min-h-11">
            {create.isPending ? "Making the code…" : "Create QR code"}
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/Dashboard/qr-codes">Cancel</Link>
          </Button>
        </div>
      </section>

      <section className="flex flex-[0_1_320px] flex-col items-center gap-3 rounded-lg border border-[#EBECED] bg-white p-6">
        <h2 className="self-start text-[12px] font-semibold uppercase tracking-wide text-[#4E4F52]">Preview</h2>
        <QrPreview input={{ slug: shownSlug, color, show_pin: showPin }} label="Preview of the QR code" />
        <p className="break-all text-center font-mono text-[13px] text-[#023E8A]">
          {displayLink(publicBase)}/q/{shownSlug || "your-link"}
        </p>
        <p className="text-center text-[12px] text-[#4E4F52]">Every scan of this code is counted on its page.</p>
      </section>
    </form>
  );
}
