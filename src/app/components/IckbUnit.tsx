import { ickb } from "@ickb/sdk";
import { Trans } from "react-i18next";
import { Box, createLucideIcon, type LucideIcon } from "lucide-react";
import type { Unit } from "@/cores/ickb";

/** iCKB's icon: Lucide's droplet with a shine arc, so it has inner detail as the CKB cube has edges. */
const DropletShine = createLucideIcon("droplet-shine", [
  ["path", { d: "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z", key: "drop" }],
  ["path", { d: "M8.5 15a3.5 3.5 0 0 0 3.5 3.5", key: "shine" }],
]);

const unitIcons: Record<Unit, LucideIcon> = { CKB: Box, iCKB: DropletShine };

/**
 * An asset's name behind its own icon, sized by the text around it, so the tabs, the cards, the
 * headline and the chart name the two sides of a conversion alike.
 */
export function IckbUnit({
  unit,
  className = "",
  stacked = false,
}: {
  unit: Unit;
  className?: string;
  /** In rows listed one under another: the name takes the width of "iCKB" whichever it is. */
  stacked?: boolean;
}) {
  const Icon = unitIcons[unit];
  return (
    // items-baseline with the icon centred apart: the name keeps the baseline of its line.
    <span className={`inline-flex items-baseline gap-[0.25em] whitespace-nowrap ${className}`}>
      <Icon aria-hidden className="h-[1.15em] w-[1.15em] shrink-0 self-center" />
      {stacked ? (
        // The name over a hidden "iCKB" in one grid cell, which sizes it in any font.
        <span className="inline-grid">
          <span aria-hidden className="invisible col-start-1 row-start-1">iCKB</span>
          <span className="col-start-1 row-start-1">{unit}</span>
        </span>
      ) : (
        unit
      )}
    </span>
  );
}

/**
 * A direction in its agreed words, each side behind its icon. `stacked` gives both names one
 * width: "iCKB" is wider than "CKB", so down a list of both directions the word between them
 * and the second icon would otherwise start at two different places.
 */
export function IckbDirection({ direction, stacked = false }: { direction: ickb.ConversionDirection; stacked?: boolean }) {
  return (
    <span className="whitespace-nowrap">
      <Trans
        i18nKey={`ickbDirection.${direction}`}
        components={{ ckb: <IckbUnit unit="CKB" stacked={stacked} />, ickb: <IckbUnit unit="iCKB" stacked={stacked} /> }}
      />
    </span>
  );
}
