"use client";

import React, { createContext, useContext, useRef, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useQueryClient } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { useNotification } from "@/context/NotificationProvider";
import { conversionFailureMessage, ickbStateOptions, previewKey } from "@/cores/ickb";
import { formatError } from "@/utils/errorUtils";
import { useGetExplorerLink } from "@/hooks/Explorer";

// How long after the send the watch waits for a last step before it unlocks the app. The
// SDK keeps no timeout of its own: breaking its loop is the cancel.
const WATCH_LIMIT_MS = 10 * 60 * 1000;

interface IckbTransaction {
  /** From the click to the last step: no other conversion may start. */
  isBusy: boolean;
  /**
   * Builds from a fresh state read, then signs, sends and watches one conversion; zero collects.
   * True once it went through: committed, or sent and still pending at the watch limit. A
   * declined signature, an expiry, a rejection or a build that cannot go ahead is false, so the
   * form keeps its amount for another try.
   */
  convert: (
    direction: ickb.ConversionDirection,
    amount: bigint,
  ) => Promise<boolean>;
}

const IckbTransactionContext = createContext<IckbTransaction | undefined>(
  undefined,
);

/**
 * The app's one iCKB transaction at a time. Session only: a reload drops the watch, and
 * the next conversion is built from committed cells.
 */
export function IckbTransactionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const signer = ccc.useSigner();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { showNotification, removeNotification } = useNotification();
  const { index: explorer } = useGetExplorerLink();
  // A notification naming a transaction: its hash shortened, as a link to it on the explorer
  // NervDAO uses for the connected network, so a 66-character hash doesn't fill the toast.
  const withTx = (key: string, hash: string, values: Record<string, string> = {}) => (
    <Trans
      i18nKey={key}
      values={{ ...values, hash: `${hash.slice(0, 6)}…${hash.slice(-4)}` }}
      components={{
        tx: (
          <a
            href={`${explorer}/transaction/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            // Whole, so the toast's wrap-anywhere never splits the short hash.
            className="underline whitespace-nowrap"
          />
        ),
      }}
    />
  );
  const [isBusy, setIsBusy] = useState(false);
  // A mirror of isBusy, read synchronously so a double click cannot start two sends.
  const busy = useRef(false);

  const run = async (action: (signer: ccc.Signer) => Promise<boolean>) => {
    if (!signer || busy.current) {
      return false;
    }
    busy.current = true;
    setIsBusy(true);
    try {
      return await action(signer);
    } catch (error) {
      // A throw is a defect, a node that cannot answer or an answer that fails a check, not
      // an outcome a user acts on. The SDK throws only before the broadcast.
      console.error("iCKB transaction failed:", error);
      showNotification("error", t("ickbTx.unexpectedError"));
      return false;
    } finally {
      busy.current = false;
      setIsBusy(false);
    }
  };

  // Runs the SDK's commit loop to its last step, or to the watch limit, one notification
  // per step. True when it committed or is still pending at the limit: sent either way.
  const commit = async (
    signer: ccc.Signer,
    built: Extract<ickb.ConversionTransactionResult, { ok: true }>,
  ) => {
    let progressId: string | undefined;
    let shown: string | undefined;
    // Replaced only when its text changes, so a step every 10 s doesn't flicker it.
    const progress = (text: string, message: React.ReactNode = text) => {
      if (text === shown) return;
      if (progressId) removeNotification(progressId);
      progressId = showNotification("progress", message);
      shown = text;
    };
    let sentAt: number | undefined;
    let wentThrough = false;
    try {
      for await (const step of ickb.commitTransaction(signer, built)) {
        const hash = step.txHash;
        if (step.ok && step.status === "committed") {
          wentThrough = true;
          showNotification("success", withTx("ickbTx.confirmed", hash));
        } else if (step.ok) {
          sentAt ??= Date.now();
          // A cause on a step that isn't last is a read or broadcast the SDK retries. The plain
          // wait reads as Deposit's and Transfer's; the hash shows once there is a reason to look.
          if (step.cause) {
            const error = step.cause.message;
            progress(`${hash} ${error}`, withTx("ickbTx.retrying", hash, { error }));
          } else {
            progress(t("notifications.pendingTransaction"));
          }
          if (Date.now() - sentAt >= WATCH_LIMIT_MS) {
            showNotification("warning", withTx("ickbTx.stillPending", hash));
            wentThrough = true;
            break;
          }
        } else if (step.reason === "not-signed") {
          showNotification(
            "info",
            t("ickbTx.notSigned", { error: formatError(step.cause) }),
          );
        } else if (step.reason === "expired") {
          showNotification("error", t("ickbTx.expired"));
        } else if (step.reason === "abandoned") {
          showNotification("error", withTx("ickbTx.abandoned", hash));
        } else {
          showNotification(
            "error",
            withTx("ickbTx.rejected", hash, {
              detail: step.cause?.message ?? t("ickbTx.noDetail"),
            }),
          );
        }
      }
    } finally {
      if (progressId) removeNotification(progressId);
    }
    // Not awaited: the busy state ends with the outcome the user was shown, not seconds later
    // when the full state read returns. The next send reads fresh state before it builds.
    // History follows the new state on its own: its query is keyed by the state read.
    void queryClient.invalidateQueries({ queryKey: ["ickbState"] });
    return wentThrough;
  };

  const convert = (direction: ickb.ConversionDirection, amount: bigint) =>
    run(async (signer) => {
      // A fresh read: the previewed state can be a refetch interval old, its cells spent since.
      const state = await queryClient.fetchQuery(ickbStateOptions(signer));
      if (amount === BigInt(0) && !state.hasCollectable) {
        // The SDK throws on a collection with nothing to collect; the fresh read may have found none.
        showNotification("info", t("ickbTx.nothingToCollect"));
        return false;
      }
      const built = await ickb.buildConversionTransaction(
        signer,
        state,
        direction,
        amount,
      );
      if (!built.ok) {
        showNotification(
          "error",
          conversionFailureMessage(t, built, direction),
        );
        return false;
      }
      if (amount > BigInt(0)) {
        // Show the build the wallet signs, not the older preview: between the two reads its
        // kind can flip, and with it Ready by days and the fee. The form keys its preview by
        // the state object the cache holds, then renders it; React Query delivers cache
        // updates on a timeout, so yielding one task lets that render land first.
        const shown = queryClient.getQueryData(ickbStateOptions(signer).queryKey) ?? state;
        queryClient.setQueryData(previewKey(signer, shown, direction, amount), built);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return commit(signer, built);
    });

  return (
    <IckbTransactionContext.Provider value={{ isBusy, convert }}>
      {children}
    </IckbTransactionContext.Provider>
  );
}

export function useIckbTransaction(): IckbTransaction {
  const context = useContext(IckbTransactionContext);
  if (context === undefined) {
    throw new Error(
      "useIckbTransaction must be used within an IckbTransactionProvider",
    );
  }
  return context;
}
