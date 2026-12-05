"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { useNotification } from "@/context/NotificationProvider";
import { conversionFailureMessage, identityKey, markSent, readMoment, setSend, useSend, type ConversionFailure } from "@/cores/ickb";
import type { TFunction } from "i18next";
import { ButtonLoadingContent } from "@/app/components/ButtonLoadingContent";
import { formatError } from "@/utils/errorUtils";
import { useGetExplorerLink } from "@/hooks/Explorer";

// How long after the send the watch waits for a last step before it unlocks the app. The
// SDK keeps no timeout of its own: breaking its loop is the cancel.
const WATCH_LIMIT_MS = 10 * 60 * 1000;

type Built = Extract<ickb.ConversionTransactionResult, { ok: true }>;

interface IckbTransaction {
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
  const { busy } = useSend();

  // Runs the SDK's commit loop to its last step, or to the watch limit, one notification per
  // step.
  const convert = async (built: Built) => {
    if (!signer || busy) {
      return false;
    }
    setSend({ busy: true, sent: false });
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
    let declined = false;
    try {
      for await (const step of ickb.commitTransaction(signer, built)) {
        const hash = step.txHash;
        if (step.ok && step.status === "committed") {
          wentThrough = true;
          showNotification("success", withTx("ickbTx.confirmed", hash));
        } else if (step.ok) {
          // The first step after the wallet signs: the action now waits for the network.
          if (sentAt === undefined) {
            sentAt = Date.now();
            setSend({ sent: true });
          }
          // A cause, on `sent` or `pending`, is a broadcast or read the SDK retries by itself: logged,
          // not shown, since the transaction may still confirm and the error would read as a
          // failure. The plain wait reads as Deposit's and Transfer's. The hash links only from
          // final outcomes, since a waiting message gives no reason yet to look it up.
          if (step.cause) {
            console.warn("iCKB transaction retrying:", step.cause);
            progress(t("ickbTx.retrying"));
          } else {
            progress(t("notifications.pendingTransaction"));
          }
          if (Date.now() - sentAt >= WATCH_LIMIT_MS) {
            showNotification("warning", withTx("ickbTx.stillPending", hash));
            wentThrough = true;
            break;
          }
        } else if (step.reason === "not-signed") {
          declined = true;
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
      return wentThrough;
    } catch (error) {
      // A throw is a defect, a node that cannot answer or an answer that fails a check, not
      // an outcome a user acts on. The SDK throws only before the broadcast.
      console.error("iCKB transaction failed:", error);
      showNotification("error", t("ickbTx.unexpectedError"));
      return false;
    } finally {
      if (progressId) removeNotification(progressId);
      // A declined signature changes nothing: the build on screen stays, ready to sign again.
      // Any other end leaves that build dead or spent, so it marks a send, freezing the cards
      // until a fresh read (useConversionPreview), still `sent` if a `sent` step arrived, which
      // every rejection or abandonment follows; an expiry or a throw, both before the broadcast,
      // leave it unset. Busy ends with the outcome, not with the refresh.
      if (!declined) {
        markSent(queryClient);
      }
      setSend({ busy: false });
    }
  };

  return (
    <IckbTransactionContext.Provider value={{ convert }}>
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
 * so the button never dims; a failure, or nothing to build, clears it. Tied to the direction
 * and amount (the provider is keyed by signer), so it never outlives either.
 *
 * Frozen from a send's start until a state read begun after the app's last send arrives: the
 * card keeps the pair it showed, even against a build already running, and its controls stay
 * locked. A send that ended leaves the state before it on screen, which may still hold what
 * the send spent, so it is never built on, nor shown after, and the card moves only once a
 * fresh read is in. Offline, or while reads fail, it stays frozen. A declined signature ends no
 * send, so the card unfreezes at once on the pair it showed.
 */
export function useConversionPreview(
  state: ickb.State,
  direction: ickb.ConversionDirection,
  amount: bigint,
) {
  const signer = ccc.useSigner();
  const send = useSend();
  const frozen = send.busy || readMoment(state) < send.at;
  // What a frozen card's button reads: the wallet until it signs, then the network; after a send
  // that sent nothing, the wait is for a new preview, not for a confirmation.
  const frozenLabel = send.sent ? "ickbRequest.toBeConfirmed" : send.busy ? "ickbRequest.signing" : "ickbTxInfo.previewLoading";
  // Zero collects, the same transaction from either tab, so both share one key.
  const way = amount > ccc.Zero ? direction : "ckb-to-ickb";
  // The SDK throws on a collection with nothing to collect.
  const canBuild = amount > ccc.Zero || state.hasCollectable;
  // The provider is keyed by signer, and a state read belongs to one signer.
  const id = `${way}/${amount}`;
  const { data, isError } = useQuery({
    queryKey: ["ickbPreview", id, identityKey(state)],
    queryFn:
      signer && canBuild && !frozen
        ? async () => ({ state, built: await ickb.buildConversionTransaction(signer, state, way, amount) })
        : skipToken,
    retry: false,
    // A build is a function of its key, whose state read is new at every refresh: rebuilding the
    // same key on focus could fail beside the build still shown.
    staleTime: Infinity,
  });
  const [held, setHeld] = useState<{ id: string; preview: Preview }>();
  // Once unfrozen, a held pair from before the last send is dropped: drawn again, it would show
  // what that send spent.
  const next = data
    ? { id, preview: data }
    : isError || !canBuild || (held && readMoment(held.preview.state) < send.at)
      ? undefined
      : held;
  if (!frozen && next?.preview !== held?.preview) {
    setHeld(next);
  }
  // The send this card confirmed is behind it once it shows a fresh read.
  useEffect(() => {
    if (!frozen && send.sent && !send.busy) setSend({ sent: false });
  }, [frozen, send.sent, send.busy]);
  const shown = held?.id === id ? held.preview : undefined;
  return { shown, isError, frozen, frozenLabel };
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
