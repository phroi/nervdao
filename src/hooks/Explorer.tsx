import { ccc } from "@ckb-ccc/connector-react";
import Link from "next/link";
import { useCallback } from "react";
import { Trans } from "react-i18next";

export function useGetExplorerLink() {
  const { client } = ccc.useCcc();

  const prefix =
    client.addressPrefix === "ckb"
      ? "https://explorer.nervos.org"
      : "https://testnet.explorer.nervos.org";

  // A message whose <tx> tag shows the hash shortened, so 66 characters don't fill the toast,
  // and linked to the explorer. Stable per explorer, since it enters callbacks' dependencies.
  const withTx = useCallback(
    (key: string, hash: string, values: Record<string, string> = {}) => (
      <Trans
        i18nKey={key}
        values={{ ...values, hash: `${hash.slice(0, 6)}…${hash.slice(-4)}` }}
        components={{
          tx: (
            <a
              href={`${prefix}/transaction/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              // Whole, so the toast's wrap-anywhere never splits the short hash.
              className="underline whitespace-nowrap"
            />
          ),
        }}
      />
    ),
    [prefix],
  );

  return {
    index: prefix,
    withTx,
    explorerAddress: (addr: string, display?: string) => {
      return (
        <Link
          className="underline"
          href={`${prefix}/address/${addr}`}
          target="_blank"
        >
          {display ?? addr}
        </Link>
      );
    },
    explorerTransaction: (txHash: string, display?: string) => {
      return (
        <Link
          className="underline"
          href={`${prefix}/transaction/${txHash}`}
          target="_blank"
        >
          {display ?? txHash}
        </Link>
      );
    },
  };
}