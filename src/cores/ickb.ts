import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { queryOptions, skipToken, useQuery, type QueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import type { TFunction } from "i18next";
import { Box, createLucideIcon, type LucideIcon } from "lucide-react";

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
export function formatTime(ms: bigint): string {
  return new Date(Number(ms)).toLocaleString(undefined, {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** The unit a span of time is told in: minutes up to 90, hours up to a day, then days. */
function unitOf(ms: number): [number, Intl.RelativeTimeFormatUnit] {
  const minute = 60_000;
  return ms <= 90 * minute ? [minute, "minute"] : ms <= 24 * 60 * minute ? [60 * minute, "hour"] : [24 * 60 * minute, "day"];
}

/**
 * How long until a conversion's Ready time, for "Ready: now" or "Ready: in 3 days", as the iCKB
 * DApp's timeUntilMaturity, rounded up. Measured from the clock: the SDK's public state does not
 * carry the tip's time, as the DApp's query does. The state's refetch re-renders it every minute.
 */
export function readyIn(at: bigint, language: string): string {
  const remaining = Number(at) - Date.now();
  // "auto" only for the localized "now": for counts it names days, and zh reads 2 days as
  // 后天, the day after tomorrow, which the rounding up can make a day late.
  if (remaining <= 0) {
    return new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(0, "second");
  }
  const format = new Intl.RelativeTimeFormat(language);
  const [size, unit] = unitOf(remaining);
  return format.format(Math.ceil(remaining / size), unit);
}

/**
 * How long ago a conversion was requested: "2d ago", zh "2天前", in the narrow style so a list's
 * right edge stays short; rounded down.
 */
export function ageOf(at: bigint, language: string): string {
  const elapsed = Math.max(0, Date.now() - Number(at));
  const format = new Intl.RelativeTimeFormat(language, { style: "narrow" });
  const [size, unit] = unitOf(elapsed);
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

// The app's state reads and sends in the order they began, so no conversion is built on a state
// read before the app's last send ended (useConversionPreview). A counter, not the clock: the
// refresh a send's end starts often begins within the same millisecond.
let moments = 0;
const readMoments = new WeakMap<ickb.State, number>();

const nextMoment = () => ++moments;

/** The moment a state's read began; 0 for one ickbStateOptions did not read. */
export const readMoment = (state: ickb.State) => readMoments.get(state) ?? 0;

// The app's sends as module state, not a provider's: the provider remounts on a wallet
// reconnect, reusing the signer object, which would forget the last send and re-enable the
// buttons in the middle of one. Accepted: a wallet signature that never settles keeps every
// account's buttons locked until a reload.
const idle = {
  /** From an iCKB conversion's click until its outcome is shown: no other may start. */
  busy: false,
  /** The moment the app's last send ended, 0 before any. */
  at: 0,
  /**
   * Whether the running or last iCKB conversion put a transaction on the network, or may have;
   * cleared once a card shows a fresh read, so no other account's card reads it later.
   */
  sent: false,
};
let send = idle;
const sendListeners = new Set<() => void>();

export function setSend(change: Partial<typeof idle>) {
  send = { ...send, ...change };
  sendListeners.forEach((listener) => listener());
}

/**
 * Ends any of the app's sends, iCKB or not and whatever its outcome: what it spent or created
 * changes the cells an iCKB conversion builds on, so no preview may use a state read before now,
 * and the refresh brings one read after. History follows on its own: its query is keyed by the
 * state read. `sent` is the iCKB conversion's own: it stands while one runs, and another send's
 * end outside one leaves the cards nothing to confirm, only a preview to prepare.
 */
export function markSent(queryClient: QueryClient) {
  setSend(send.busy ? { at: nextMoment() } : { at: nextMoment(), sent: false });
  // Cancelled first: every read in flight began before the send, and invalidating alone lets a
  // first read, one without data yet, run on, leaving the cards to wait for the interval.
  void queryClient.cancelQueries({ queryKey: ["ickbState"] });
  void queryClient.invalidateQueries({ queryKey: ["ickbState"] });
}

function subscribeSends(listener: () => void) {
  sendListeners.add(listener);
  return () => {
    sendListeners.delete(listener);
  };
}

/** The app's sends as they stand; re-renders at each change. */
export function useSend() {
  return useSyncExternalStore(subscribeSends, () => send, () => idle);
}

/**
 * The account's iCKB state, read once per signer and shared by every screen through the
 * app-wide query cache: what the dashboard and the iCKB page show, and what a conversion
 * plans with.
 */
export function ickbStateOptions(signer: ccc.Signer | undefined) {
  return queryOptions({
    queryKey: ["ickbState", identityKey(signer)],
    queryFn: signer
      ? async () => {
          // Taken at the start: a read still running as a send ends may miss it.
          const at = nextMoment();
          const state = await ickb.readState(signer);
          readMoments.set(state, at);
          return state;
        }
      : skipToken,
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
