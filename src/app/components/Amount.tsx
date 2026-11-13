import React from "react";

/**
 * An amount and its unit for stacked rows that mix CKB and iCKB: the unit sits right-aligned
 * in a box as wide as "iCKB", so right-aligned rows end both their numbers and their units at
 * the same x, and tabular digits line the numbers up column by column. A value without a unit
 * (a date, a percentage) ends at that same right edge.
 */
export function Amount({ value, unit }: { value: string; unit: string }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      {value}
      <span className="inline-block w-[2.7em] pl-[0.25em] text-right">{unit}</span>
    </span>
  );
}
