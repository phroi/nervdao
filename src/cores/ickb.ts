import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import type { TFunction } from "i18next";

/**
 * A client cache sized for the SDK's reads: a pool and an order book span more blocks and
 * transactions than CCC's default cache holds.
 */
export function newClientCache(): ccc.ClientCacheMemory {
  return new ccc.ClientCacheMemory(...ickb.CACHE_SIZES);
}

const identityKeys = new WeakMap<object, number>();
let nextIdentityKey = 1;

/**
 * A query-key part naming one object, such as a signer or a state read: the connector
 * replaces the signer when the wallet or its network changes, and neither has a
 * serializable identity of its own.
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

/** The account's newest `count` conversions, and whether older ones exist. */
export async function readHistoryPage(
  signer: ccc.Signer,
  count: number,
): Promise<{ entries: ickb.HistoryEntry[]; hasMore: boolean }> {
  const entries: ickb.HistoryEntry[] = [];
  // One entry past the page tells whether to offer more; the break stops the reads.
  for await (const entry of ickb.readHistory(signer)) {
    entries.push(entry);
    if (entries.length > count) {
      break;
    }
  }
  return { entries: entries.slice(0, count), hasMore: entries.length > count };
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
    refetchInterval: 30000,
  });
}

export function useIckbState() {
  return useQuery(ickbStateOptions(ccc.useSigner()));
}

/**
 * Gives the client a new cache after a failed transaction: CCC's `clear()` keeps old
 * headers, which a reorg can make stale, and SDK sends bypass CCC's marking of spent cells.
 */
export function resetClientCache(client: ccc.Client): void {
  client.cache = newClientCache();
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
  }
}
