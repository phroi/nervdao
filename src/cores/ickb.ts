import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import { Box, createLucideIcon, type LucideIcon } from "lucide-react";

/**
 * A client cache sized for the SDK's reads: a pool and an order book span more blocks and
 * transactions than CCC's default cache holds.
 */
export function newClientCache(): ccc.ClientCacheMemory {
  return new ccc.ClientCacheMemory(...ickb.CACHE_SIZES);
}

/**
 * Each direction drawn as what it yields: iCKB as NervDAO's droplet, CKB as an outlined cube (a
 * hexagon split into three faces), the same stroke and size. The droplet carries a shine arc at
 * the cube's stroke, so it has inner detail as the cube has its edges. The tabs, Collect's cards
 * and Completed's share them.
 */
const DropletShine = createLucideIcon("droplet-shine", [
  // Lucide's droplet, unchanged.
  ["path", { d: "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z", key: "drop" }],
  // The shine: a quarter arc inside the drop's lower left.
  ["path", { d: "M8.5 15a3.5 3.5 0 0 0 3.5 3.5", key: "shine" }],
]);

export const directionIcons: Record<ickb.ConversionDirection, LucideIcon> = {
  "ckb-to-ickb": DropletShine,
  "ickb-to-ckb": Box,
};

/**
 * A conversion's date and time to the minute, in the browser's locale. Ready is an estimate and
 * the other times only date a conversion, so seconds would claim precision or add noise.
 */
export function formatTime(ms: bigint | number): string {
  return new Date(Number(ms)).toLocaleString(undefined, {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * How long until a conversion's Ready time, for "Ready: now" or "Ready: in 3 days", as the iCKB
 * DApp's timeUntilMaturity: minutes up to 90, hours up to a day, then days, each rounded up.
 * Measured from the clock: the SDK's public state does not carry the tip's time, as the DApp's
 * query does. The state's refetch re-renders it every minute.
 */
export function readyIn(at: bigint, language: string): string {
  const locale = language === "zh" ? "zh-CN" : "en-US";
  const remaining = Number(at) - Date.now();
  // "auto" only for the localized "now": for counts it names days, and zh-CN reads 2 days as
  // 后天, the day after tomorrow, which the rounding up can make a day late.
  if (remaining <= 0) {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "second");
  }
  const format = new Intl.RelativeTimeFormat(locale);
  const minute = 60_000;
  const [size, unit]: [number, Intl.RelativeTimeFormatUnit] =
    remaining <= 90 * minute ? [minute, "minute"] : remaining <= 24 * 60 * minute ? [60 * minute, "hour"] : [24 * 60 * minute, "day"];
  return format.format(Math.ceil(remaining / size), unit);
}

/**
 * How long ago a conversion was requested, as T3 Code dates its settled threads: "2d ago", zh
 * "2天前", in the narrow style so a list's right edge stays short. Minutes up to 90, hours up to a
 * day, then days, each rounded down.
 */
export function ageOf(at: bigint, language: string): string {
  return ageText(Math.max(0, Date.now() - Number(at)), language);
}

/** ageOf's words for an elapsed time in ms; pure, for a sample age rendered without a clock. */
export function ageText(elapsed: number, language: string): string {
  const format = new Intl.RelativeTimeFormat(language === "zh" ? "zh-CN" : "en-US", { style: "narrow" });
  const minute = 60_000;
  const [size, unit]: [number, Intl.RelativeTimeFormatUnit] =
    elapsed <= 90 * minute ? [minute, "minute"] : elapsed <= 24 * 60 * minute ? [60 * minute, "hour"] : [24 * 60 * minute, "day"];
  return format.format(-Math.floor(elapsed / size), unit);
}

const identityKeys = new WeakMap<object, number>();
let nextIdentityKey = 1;

/**
 * A query-key part naming one object, such as a signer or a state read, neither of which
 * has a serializable identity of its own. The connector replaces the signer when the
 * wallet switches account or network while connected, but a reconnect can reuse the same
 * signer object for another account: the state read asks the signer for its addresses
 * every time, so a refetch heals that.
 */
export function identityKey(value: object | undefined): number {
  if (value === undefined) {
    return 0;
  }
  let key = identityKeys.get(value);
  if (key === undefined) {
    key = nextIdentityKey++;
    identityKeys.set(value, key);
  }
  return key;
}

/**
 * The query key of a conversion preview: the build for this signer, state read, direction and
 * amount. The form reads it, and a send writes its own build under it before the wallet opens,
 * so the screen shows what is signed.
 */
export function previewKey(
  signer: ccc.Signer | undefined,
  state: object,
  direction: ickb.ConversionDirection,
  amount: bigint,
) {
  return ["ickbPreview", identityKey(signer), identityKey(state), direction, String(amount)];
}

/**
 * The account's newest `rows` conversions, ongoing ones included (Completed skips those at
 * render), and whether older ones exist.
 */
export async function readHistoryPage(
  signer: ccc.Signer,
  rows: number,
): Promise<{ entries: ickb.HistoryEntry[]; hasMore: boolean }> {
  const entries: ickb.HistoryEntry[] = [];
  // One entry past the page tells whether to offer more; returning stops the reads.
  for await (const entry of ickb.readHistory(signer)) {
    if (entries.length >= rows) {
      return { entries, hasMore: true };
    }
    entries.push(entry);
  }
  return { entries, hasMore: false };
}

/**
 * The account's iCKB state, read once per signer and shared by every screen through the
 * app-wide query cache: what the dashboard and the iCKB page show, and what a conversion
 * plans with.
 */
export function ickbStateOptions(signer: ccc.Signer | undefined) {
  return queryOptions({
    queryKey: ["ickbState", identityKey(signer)],
    queryFn: signer ? () => ickb.readState(signer) : skipToken,
    // A minute, as the iCKB DApp refreshes; the app's own sends refresh at once.
    refetchInterval: 60_000,
  });
}

export function useIckbState() {
  return useQuery(ickbStateOptions(ccc.useSigner()));
}

export type ConversionFailure = Extract<
  ickb.ConversionTransactionResult,
  { ok: false }
>;

/** What a build that returned a failure value tells the user. */
export function conversionFailureMessage(
  t: TFunction,
  failure: ConversionFailure,
  direction: ickb.ConversionDirection,
): string {
  switch (failure.reason) {
    case "amount-too-small":
      return t("ickbTxInfo.amountTooSmall", {
        minimum: ccc.fixedPointToString(failure.minimum),
        unit: direction === "ckb-to-ickb" ? "CKB" : "iCKB",
      });
    case "insufficient-ckb":
      return t("ickbTxInfo.insufficientCkb");
    case "insufficient-ickb":
      return t("ickbTxInfo.insufficientIckb");
    case "insufficient-capacity":
      return t("ickbTxInfo.insufficientCapacity");
    case "inputs-pending":
      return t("ickbTxInfo.inputsPending");
  }
}
