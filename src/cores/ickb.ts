import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";

/**
 * A client cache sized for the SDK's reads: a pool and an order book span more blocks and
 * transactions than CCC's default cache holds.
 */
export function newClientCache(): ccc.ClientCacheMemory {
  return new ccc.ClientCacheMemory(...ickb.CACHE_SIZES);
}

const signerKeys = new WeakMap<ccc.Signer, number>();
let nextSignerKey = 1;

/**
 * A query-key part naming one signer object: the connector replaces the signer when the
 * wallet or its network changes, and a signer has no serializable identity of its own.
 */
export function signerKey(signer: ccc.Signer | undefined): number {
  if (signer === undefined) {
    return 0;
  }
  let key = signerKeys.get(signer);
  if (key === undefined) {
    key = nextSignerKey++;
    signerKeys.set(signer, key);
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
