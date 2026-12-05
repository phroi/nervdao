"use client";

import React, { createContext, useContext, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { useNotification } from "@/context/NotificationProvider";
import { conversionFailureMessage, identityKey, nextMoment, readMoment, type ConversionFailure } from "@/cores/ickb";
import type { TFunction } from "i18next";
import { ButtonLoadingContent } from "@/app/components/ButtonLoadingContent";
import { formatError } from "@/utils/errorUtils";
import { useGetExplorerLink } from "@/hooks/Explorer";

// How long after the send the watch waits for a last step before it unlocks the app. The
// SDK keeps no timeout of its own: breaking its loop is the cancel.
const WATCH_LIMIT_MS = 10 * 60 * 1000;

type Built = Extract<ickb.ConversionTransactionResult, { ok: true }>;

interface IckbTransaction {
  /** From the click until the outcome is shown: no other conversion may start. */
  isBusy: boolean;
  /** The moment (nextMoment) the app's last send ended, 0 before any. */
  lastSend: number;
  /**
   * Signs, sends and watches the build on screen, so the wallet signs what the page shows.
   * True once it went through: committed, or sent and still pending at the watch limit. A
   * declined signature, an expiry or a rejection is false, so the form keeps its amount for
   * another try.
   */
  convert: (built: Built) => Promise<boolean>;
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
  const [lastSend, setLastSend] = useState(0);

  // Runs the SDK's commit loop to its last step, or to the watch limit, one notification
  // per step. True when it committed or is still pending at the limit: sent either way.
  const commit = async (
    signer: ccc.Signer,
    built: Built,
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
    return wentThrough;
  };

  const convert = async (built: Built) => {
    if (!signer || isBusy) {
      return false;
    }
    setIsBusy(true);
    try {
      // Awaited, so busy lasts until the outcome is shown.
      return await commit(signer, built);
    } catch (error) {
      // A throw is a defect, a node that cannot answer or an answer that fails a check, not
      // an outcome a user acts on. The SDK throws only before the broadcast.
      console.error("iCKB transaction failed:", error);
      showNotification("error", t("ickbTx.unexpectedError"));
      return false;
    } finally {
      // Whatever the outcome, a build that went out is spent or dead, so from here no preview
      // uses a state read before now, and the refresh brings one read after. Not awaited: busy
      // ends with the outcome, and a refresh that fails, or waits for the page while the user
      // is elsewhere, leaves the buttons preparing rather than offering the pre-send state.
      // History follows the new state on its own: its query is keyed by the state read.
      setLastSend(nextMoment());
      void queryClient.invalidateQueries({ queryKey: ["ickbState"] });
      setIsBusy(false);
    }
  };

  return (
    <IckbTransactionContext.Provider value={{ isBusy, lastSend, convert }}>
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

type Preview = { state: ickb.State; built: ickb.ConversionTransactionResult };

/**
 * The build a Request or Collect button signs, with the state it came from. It is kept in
 * component state rather than read from the query, so it changes only when a build settles:
 * a state refresh keeps the previous pair on screen and signable until the new build is in,
 * so the button never dims; a failure, or nothing to build, clears it; a send in flight
 * freezes it, even against a build already running. Tied to the direction and amount (the
 * provider is keyed by signer), so it never outlives either. Never built on, nor shown from, a
 * state read before the app's last send ended, which may still hold what that send spent: until
 * a later read arrives, the button prepares.
 */
export function useConversionPreview(
  state: ickb.State,
  direction: ickb.ConversionDirection,
  amount: bigint,
) {
  const signer = ccc.useSigner();
  const { isBusy, lastSend } = useIckbTransaction();
  // Zero collects, the same transaction from either tab, so both share one key.
  const way = amount > ccc.Zero ? direction : "ckb-to-ickb";
  // The SDK throws on a collection with nothing to collect.
  const canBuild = amount > ccc.Zero || state.hasCollectable;
  const isFresh = readMoment(state) > lastSend;
  // The provider is keyed by signer, and a state read belongs to one signer.
  const id = `${way}/${amount}`;
  const { data, isError } = useQuery({
    queryKey: ["ickbPreview", id, identityKey(state)],
    queryFn:
      signer && canBuild && isFresh
        ? async () => ({ state, built: await ickb.buildConversionTransaction(signer, state, way, amount) })
        : skipToken,
    enabled: !isBusy,
    retry: false,
    // A build is a function of its key, whose state read is new at every refresh: rebuilding the
    // same key on focus could fail beside the build still shown.
    staleTime: Infinity,
    // Dropped once no card shows it: back on the page after a send made elsewhere, a cached
    // build from before that send must not come back signable.
    gcTime: 0,
  });
  const [held, setHeld] = useState<{ id: string; preview: Preview }>();
  const next = data ? { id, preview: data } : isError || !canBuild ? undefined : held;
  if (!isBusy && next?.preview !== held?.preview) {
    setHeld(next);
  }
  const shown = held?.id === id && readMoment(held.preview.state) > lastSend ? held.preview : undefined;
  return { shown, isError: isFresh && isError };
}

/**
 * A failed build's reason, as the button it disables says it. Another send holding the inputs
 * ends by itself, so that one reads as waiting, with the spinner, not as a fault.
 */
export function failureLabel(
  t: TFunction,
  failure: ConversionFailure,
  direction: ickb.ConversionDirection,
) {
  const reason = conversionFailureMessage(t, failure, direction);
  return failure.reason === "inputs-pending" ? <ButtonLoadingContent>{reason}</ButtonLoadingContent> : reason;
}
