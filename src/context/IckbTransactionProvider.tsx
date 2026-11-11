"use client";

import React, { createContext, useContext, useRef, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNotification } from "@/context/NotificationProvider";
import {
  conversionFailureMessage,
  ickbStateOptions,
  resetClientCache,
} from "@/cores/ickb";
import { formatError } from "@/utils/errorUtils";

const CONFIRMATION_WINDOW_MS = 60000;

interface IckbTransaction {
  /** A conversion is being built, signed, sent or watched: no other may start. */
  isBusy: boolean;
  /** A sent transaction neither committed nor rejected yet: it blocks every new send. */
  pendingHash: ccc.Hex | undefined;
  /** Builds from a fresh state read, signs, sends and watches one conversion; zero collects. */
  convert: (
    direction: ickb.ConversionDirection,
    amount: bigint,
  ) => Promise<void>;
  /** Watches the pending hash for another window, without signing or sending again. */
  recheck: () => Promise<void>;
  /**
   * Runs a send built outside the SDK (DAO deposit, DAO withdraw, Transfer) as the app's one
   * transaction, then reads the iCKB state again. It does nothing while another transaction
   * is busy or pending: those sends pick cells through CCC, which an SDK send doesn't mark
   * spent, so a send right after a conversion would double-spend and the node would refuse it.
   */
  exclusive: (send: () => Promise<void>) => Promise<void>;
}

const IckbTransactionContext = createContext<IckbTransaction | undefined>(
  undefined,
);

/**
 * The app's one transaction at a time, iCKB conversions and every other send alike.
 * Session only: a reload starts with nothing pending, and the next conversion is built
 * from committed cells.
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
  const [isBusy, setIsBusy] = useState(false);
  const [pendingHash, setPendingHash] = useState<ccc.Hex>();
  // Mirrors of the state above, read synchronously so a double click cannot start two sends.
  const busy = useRef(false);
  const pending = useRef<ccc.Hex | undefined>(undefined);

  const setPending = (txHash: ccc.Hex | undefined) => {
    pending.current = txHash;
    setPendingHash(txHash);
  };

  const run = async (action: (signer: ccc.Signer) => Promise<void>) => {
    if (!signer || busy.current) {
      return;
    }
    busy.current = true;
    setIsBusy(true);
    try {
      await action(signer);
    } catch (error) {
      // A throw is a defect, a node that cannot answer or an answer that fails a check, not
      // an outcome a user acts on. A hash already sent stays pending for a recheck.
      console.error("iCKB transaction failed:", error);
      showNotification("error", t("ickbTx.unexpectedError"));
      resetClientCache(signer.client);
    } finally {
      busy.current = false;
      setIsBusy(false);
    }
  };

  const watch = async (signer: ccc.Signer, txHash: ccc.Hex) => {
    const progressId = showNotification(
      "progress",
      t("ickbTx.waiting", {
        hash: txHash,
        seconds: CONFIRMATION_WINDOW_MS / 1000,
      }),
    );
    let done: ickb.WaitTransactionResult;
    try {
      done = await ickb.waitTransaction(signer.client, txHash, {
        timeout: CONFIRMATION_WINDOW_MS,
      });
    } finally {
      removeNotification(progressId);
    }
    if (done.ok) {
      setPending(undefined);
      showNotification("success", t("ickbTx.confirmed", { hash: txHash }));
    } else {
      resetClientCache(signer.client);
      if (done.reason === "timed-out") {
        // It may still confirm: the hash stays pending and the form offers a recheck.
        showNotification(
          "warning",
          t("ickbTx.timedOut", {
            hash: txHash,
            seconds: CONFIRMATION_WINDOW_MS / 1000,
          }),
        );
        return;
      }
      setPending(undefined);
      showNotification(
        "error",
        t("ickbTx.rejected", {
          hash: txHash,
          detail: done.detail ?? t("ickbTx.noDetail"),
        }),
      );
    }
    await refresh();
  };

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["ickbState"] }),
      queryClient.invalidateQueries({ queryKey: ["ickbHistory"] }),
    ]);

  const convert = (direction: ickb.ConversionDirection, amount: bigint) =>
    run(async (signer) => {
      if (pending.current) {
        return;
      }
      // A fresh read: the previewed state can be a refetch interval old, its cells spent since.
      const state = await queryClient.fetchQuery(ickbStateOptions(signer));
      if (amount === BigInt(0) && !state.hasCollectable) {
        // The SDK throws on a collection with nothing to collect; the fresh read may have found none.
        showNotification("info", t("ickbTx.nothingToCollect"));
        return;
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
        return;
      }
      const sent = await ickb.signAndSendTransaction(signer, built);
      if (!sent.ok && sent.reason === "not-signed") {
        showNotification(
          "info",
          t("ickbTx.notSigned", { error: formatError(sent.cause) }),
        );
        return;
      }
      if (!sent.ok && sent.reason === "expired") {
        showNotification("error", t("ickbTx.expired"));
        resetClientCache(signer.client);
        return;
      }
      // Sent, or maybe: a lost answer may still have reached the node, so the hash is
      // watched and never sent again; a resend could not tell what became of the first.
      setPending(sent.txHash);
      if (!sent.ok) {
        showNotification(
          "warning",
          t("ickbTx.maybeSent", { hash: sent.txHash }),
        );
      }
      await watch(signer, sent.txHash);
    });

  const recheck = () =>
    run(async (signer) => {
      if (pending.current) {
        await watch(signer, pending.current);
      }
    });

  const exclusive = (send: () => Promise<void>) =>
    run(async () => {
      if (pending.current) {
        return;
      }
      try {
        await send();
      } finally {
        await refresh();
      }
    });

  return (
    <IckbTransactionContext.Provider
      value={{ isBusy, pendingHash, convert, recheck, exclusive }}
    >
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
