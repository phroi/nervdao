import { ccc } from "@ckb-ccc/connector-react";

/*
 * The iCKB page's figures, as the iCKB DApp's (interface/src/shared/figures.ts): thousands
 * grouped and two decimals, in one format for every language, so a figure and the amount field
 * group alike. NervDAO's own pages keep formatBalance.
 */

/**
 * CCC's exact decimal string, typed for Intl, which formats a numeric string as written rather
 * than through a double that cannot hold eight decimals of a large amount.
 */
function exactDecimal(shannons: bigint): `${number}` {
  return ccc.fixedPointToString(shannons) as `${number}`;
}

// A balance rounds toward zero, so a figure the user types back never exceeds what is held.
const balanceFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  roundingMode: "trunc",
});

/** A balance or a held amount: two decimals, thousands grouped, never above the amount. */
export function figureText(shannons: bigint): string {
  return balanceFormat.format(exactDecimal(shannons));
}

// An estimate rounds half up, the default: it is no promise of a lower bound.
const estimateFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** An estimate: two decimals, thousands grouped, rounded half up. */
export function twoDecimals(shannons: bigint): string {
  return estimateFormat.format(exactDecimal(shannons));
}

/** An exact amount, every decimal kept, its whole part grouped. */
export function exactText(shannons: bigint): string {
  return groupDigits(ccc.fixedPointToString(shannons));
}

/** Thousands separators for a plain decimal string, as the amount field keeps it. */
export function groupDigits(text: string): string {
  // The whole part ends at the dot, or at the end without one.
  const end = text.search(/\.|$/u);
  const whole = text.slice(0, end);
  let grouped = "";
  for (let index = 0; index < whole.length; index += 1) {
    if (index > 0 && (whole.length - index) % 3 === 0) {
      grouped += ",";
    }
    grouped += whole.charAt(index);
  }
  return `${grouped}${text.slice(end)}`;
}

/** Where the caret lands in `shown` after `count` of its non-separator characters. */
export function caretAfter(shown: string, count: number): number {
  let seen = 0;
  for (let index = 0; index < shown.length; index += 1) {
    if (seen === count) {
      return index;
    }
    if (shown[index] !== ",") {
      seen += 1;
    }
  }
  return shown.length;
}
