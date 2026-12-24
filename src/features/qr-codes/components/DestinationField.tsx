"use client";

import { Input } from "@/components/ui/input";
import { destinationChoices } from "../rules";

type Props = {
  value: string;
  onChange: (url: string) => void;
  publicBase: string;
  error?: string | null;
  disabled?: boolean;
  hint: string;
  /** Hide the visible label where a section heading already says it. */
  hideLabel?: boolean;
};

/** Where a code goes: quick picks for the main pages, or any address on our site. */
export function DestinationField({ value, onChange, publicBase, error, disabled, hint, hideLabel }: Props) {
  const choices = destinationChoices(publicBase);
  return (
    <div className="space-y-2">
      <label htmlFor="qr-destination" className={hideLabel ? "sr-only" : "block text-[13px] font-semibold text-[#181818]"}>
        Where it goes
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Main pages">
        {choices.map((choice) => {
          const selected = choice.url === value;
          return (
            <button
              key={choice.url}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(choice.url)}
              className={`min-h-9 rounded-full border px-3.5 text-[13px] font-semibold ${
                selected ? "border-[#023E8A] bg-[#E6EEF9] text-[#023E8A]" : "border-[#D0D5DD] bg-white text-[#344054] hover:border-[#98A2B3]"
              }`}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      <Input
        id="qr-destination"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        inputMode="url"
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby="qr-destination-hint"
        className="font-mono text-[14px]"
      />
      <p id="qr-destination-hint" className={`text-[12px] ${error ? "text-[#B42318]" : "text-[#4E4F52]"}`}>
        {error || hint}
      </p>
    </div>
  );
}
