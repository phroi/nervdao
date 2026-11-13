import React from "react";

/**
 * An amount and its unit for stacked rows that mix CKB and iCKB: the unit sits in a box as
 * wide as "iCKB", so right-aligned rows end their numbers at the same x, and tabular digits
 * line the numbers up column by column.
 */
export function Amount({ value, unit }: { value: string; unit: string }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      {value}
      <span className="inline-block w-[2.75em] pl-[0.3em] text-left">{unit}</span>
    </span>
  );
}
