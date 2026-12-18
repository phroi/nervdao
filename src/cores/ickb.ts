import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { QueryCache, QueryClient, queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

export type Unit = "CKB" | "iCKB";

/** Each direction's units: what it spends, then what it yields. */
export const directionUnits: Record<ickb.ConversionDirection, readonly [Unit, Unit]> = {
  "ckb-to-ickb": ["CKB", "iCKB"],
  "ickb-to-ckb": ["iCKB", "CKB"],
};

/** To the minute, in the browser's locale: seconds would overstate Ready's estimate or be noise. */
export function formatTime(at: Date): string {
  return at.toLocaleString(undefined, {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function unitOf(ms: number): [number, Intl.RelativeTimeFormatUnit] {
  const minute = 60_000;
  return ms <= 90 * minute ? [minute, "minute"] : ms <= 24 * 60 * minute ? [60 * minute, "hour"] : [24 * 60 * minute, "day"];
}

/**
 * "in 3 days" until Ready, rounded up; undefined once past.
 * From the clock, since the SDK's state carries no tip time; the state's poll re-renders it.
 */
export function readyIn(at: Date, language: string): string | undefined {
  const remaining = at.getTime() - Date.now();
  if (remaining <= 0) {
    return undefined;
  }
  const [size, unit] = unitOf(remaining);
  return new Intl.RelativeTimeFormat(language).format(Math.ceil(remaining / size), unit);
}

/** "2d ago", zh "2天前", rounded down; narrow, so a list's right edge stays short. */
export function ageOf(at: Date, language: string): string {
  const elapsed = Math.max(0, Date.now() - at.getTime());
  const format = new Intl.RelativeTimeFormat(language, { style: "narrow" });
  const [size, unit] = unitOf(elapsed);
  return format.format(-Math.floor(elapsed / size), unit);
}

const identityKeys = new WeakMap<object, number>();
let nextIdentityKey = 1;

/**
 * A query-key part naming a signer, which has no serializable identity. A reconnect can reuse the
 * signer object for another account; the state read asks it for its addresses each time, so a
 * refetch heals that.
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

/*
 * The app's sends, and how they keep a stale build from being signed and the iCKB page from moving
 * under the wallet. Module state, not a component's: the iCKB page remounts on a wallet reconnect,
 * which would forget a send midway. Accepted: a signature that never settles keeps every
 * account's buttons locked until a reload.
 *
 * - startSend, at an iCKB conversion's click, sets busy until its outcome shows: no other may
 *   start. It cancels every iCKB state read and build in flight, which restores each query's data
 *   from before it, and none starts while busy (the state query is disabled, the build skips), so
 *   no figure the send depends on moves while the wallet signs or the network confirms. Completed's
 *   history stays live: it shows only past conversions, and its Show more keeps working.
 * - refreshIckb, at the end of any send that went out, or of an iCKB conversion not declined,
 *   whose build is then spent or dead, moves `at`: a build on a read begun before it may
 *   spend what the send spent, so the card keeps showing it, locked, and builds nothing until a
 *   read begun after arrives; the build on that read updates and unlocks the card in one step.
 *   Offline, or while reads fail, the card stays locked.
 * - A declined signature ends no send: the cards unlock on the builds they showed, and a build
 *   startSend cancelled runs again.
 *
 * Moments order reads and sends as they began: a counter, not the clock, since the refresh a
 * send's end starts often begins within the same millisecond.
 */
let moments = 0;
const readMoments = new WeakMap<ickb.State, number>();

/** The moment a state's read began, 0 for one not read here; unique, so it also keys the read. */
export const readMoment = (state: ickb.State) => readMoments.get(state) ?? 0;

const idle = {
  busy: false,
  /** The moment the app's last send ended, 0 before any. */
  at: 0,
  /** Whether the running conversion put a transaction on the network, or may have. */
  sent: false,
};
let send = idle;
const sendListeners = new Set<() => void>();

export function setSend(change: Partial<typeof idle>) {
  send = { ...send, ...change };
  sendListeners.forEach((listener) => listener());
}

// One cache for the whole app, so the dashboard and the iCKB page share one state read. A failed
// read shows fixed words; its error goes to the console, once after its retries.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error) => console.error(error) }),
});

export function startSend() {
  setSend({ busy: true, sent: false });
  for (const queryKey of [["ickbState"], ["ickbPreview"]]) {
    void queryClient.cancelQueries({ queryKey });
  }
}

/**
 * Records a send's end, as above, and reloads only the iCKB state: its read is expensive, so only
 * the iCKB page polls it, every 60 s, and the iCKB cards would otherwise stay locked on the send's
 * spent build until the next poll.
 */
export function refreshIckb() {
  setSend({ at: ++moments });
  // Cancelled first: a read in flight began before the send, and invalidating alone lets a first
  // read, one without data yet, run on, leaving the cards to wait for the poll.
  void queryClient.cancelQueries({ queryKey: ["ickbState"] });
  void queryClient.invalidateQueries({ queryKey: ["ickbState"] });
}

function subscribeSends(listener: () => void) {
  sendListeners.add(listener);
  return () => {
    sendListeners.delete(listener);
  };
}

export function useSend() {
  return useSyncExternalStore(subscribeSends, () => send, () => idle);
}

export function ickbStateOptions(signer: ccc.Signer | undefined) {
  return queryOptions({
    queryKey: ["ickbState", identityKey(signer)],
    queryFn: signer
      ? async () => {
          // Taken at the start: a read still running as a send ends may miss it.
          const at = ++moments;
          const state = await ickb.readState(signer);
          readMoments.set(state, at);
          return state;
        }
      : skipToken,
    // A minute, as the iCKB DApp's poll; a screen opening on a younger read shows it without reading.
    staleTime: 60_000,
  });
}

// `poll` only on the iCKB page, where a user waits on the state; elsewhere it is read on load,
// on a tab shown after a minute and after a send, so a stale nav dot costs no reads.
export function useIckbState(poll = false) {
  return useQuery({
    ...ickbStateOptions(ccc.useSigner()),
    enabled: !useSend().busy,
    refetchInterval: poll && 60_000,
  });
}
