import { ickb } from "@ickb/sdk";
import { Trans } from "react-i18next";
import { unitIcons, type Unit } from "@/cores/ickb";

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
