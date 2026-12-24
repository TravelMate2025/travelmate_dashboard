"use client";

import { Switch } from "@/components/ui/switch";
import type { QrColor } from "../api";
import { COLORS } from "../rules";

type Props = {
  color: QrColor;
  showPin: boolean;
  onColor: (color: QrColor) => void;
  onShowPin: (show: boolean) => void;
  disabled?: boolean;
};

/** Colour and the TravelMate pin in the middle. */
export function LookFields({ color, showPin, onColor, onShowPin, disabled }: Props) {
  return (
    <div className="space-y-5">
      <fieldset className="space-y-2" disabled={disabled}>
        <legend className="text-[13px] font-semibold text-[#181818]">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((option) => {
            const selected = option.value === color;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onColor(option.value)}
                className={`flex min-h-11 items-center gap-2 rounded-lg border-2 bg-white py-1.5 pl-1.5 pr-3 text-[13px] font-semibold text-[#181818] ${
                  selected ? "border-[#023E8A]" : "border-[#EBECED] hover:border-[#D0D5DD]"
                }`}
              >
                <span aria-hidden className="h-7 w-7 rounded-md" style={{ background: option.hex }} />
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="text-[12px] text-[#4E4F52]">Blue is the default. The orange is a little darker than the brand orange, so every phone camera can read it.</p>
      </fieldset>
      <div className="flex items-center justify-between gap-4">
        <div>
          <label htmlFor="qr-pin" className="text-[13px] font-semibold text-[#181818]">
            TravelMate pin in the middle
          </label>
          <p className="text-[12px] text-[#4E4F52]">The code is made extra strong, so it still scans with the logo on it.</p>
        </div>
        <Switch id="qr-pin" checked={showPin} onCheckedChange={onShowPin} disabled={disabled} />
      </div>
    </div>
  );
}
