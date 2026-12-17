export function truncateString(str: string, frontChars: number, endChars: number): string {
  if (str.length <= frontChars + endChars) {
    return str;
  }
  return `${str.slice(0, frontChars)}...${str.slice(-endChars)}`;
}

export function truncateAddress(address: string, frontChars = 6, endChars = 4): string {
  return truncateString(address, frontChars, endChars);
}

export function formatBalance(balanceStr: string): string {
  const number = parseFloat(balanceStr);
  if (isNaN(number)) {
    return '0.00';
  }
  return groupDigits(number.toFixed(2));
}

/** Thousands separators for the whole part of a plain decimal string; the rest stays as is. */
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

/**
 * Sanitizes an amount field's text, as the iCKB DApp's sanitizeAmountText: digits and the first
 * dot stay, leading zeros go but the one before a dot, decimals past the 8th, CKB's and iCKB's
 * precision, are cut, and a leading dot gains a zero ("." → "0.", ".5" → "0.5").
 */
export function sanitizeNumericInput(raw: string): string {
  const [whole = "", ...decimals] = raw.replace(/[^0-9.]/g, "").split(".");
  const digits = whole.replace(/^0+(?=\d)/, "");
  if (decimals.length === 0) {
    return digits;
  }
  return `${digits === "" ? "0" : digits}.${decimals.join("").slice(0, 8)}`;
}
