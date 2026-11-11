import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";

/**
 * A client cache sized for the SDK's reads: a pool and an order book span more blocks and
 * transactions than CCC's default cache holds.
 */
export function newClientCache(): ccc.ClientCacheMemory {
  return new ccc.ClientCacheMemory(...ickb.CACHE_SIZES);
}
