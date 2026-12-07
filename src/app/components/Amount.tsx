/**
 * An amount for stacked rows mixing CKB and iCKB: its unit right-aligned in a box as wide as
 * "iCKB", so numbers and units each end on one edge; a value without a unit ends at the same one.
 */
export function Amount({ value, unit }: { value: string; unit: string }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      {value}
      <span className="inline-block w-[2.7em] pl-[0.25em] text-right">{unit}</span>
    </span>
  );
}
