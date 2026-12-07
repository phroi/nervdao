"use client";

import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { useNotification } from "@/context/NotificationProvider";
import { directionUnits, markSent, readMoment, setSend, startSend, useSend } from "@/cores/ickb";
import type { TFunction } from "i18next";
import { ButtonLoadingContent } from "@/app/components/ButtonLoadingContent";
import { formatError } from "@/utils/errorUtils";
import { useGetExplorerLink } from "@/hooks/Explorer";

// How long after the send the watch waits for a last step before it unlocks the app. The
// SDK keeps no timeout of its own: breaking its loop is the cancel.
const WATCH_LIMIT_MS = 10 * 60 * 1000;

type Built = Extract<ickb.ConversionTransactionResult, { ok: true }>;

/**
 * Signs, sends and watches the build on screen, so the wallet signs what the page shows; one
 * at a time app-wide (useSend). True once it went through: committed, or sent and still pending
 * at the watch limit. A declined signature, an expiry or a rejection is false, so the form
 * keeps its amount for another try. Session only: a reload drops the watch, and the next
 * conversion is built from committed cells.
 */
export function useConvert() {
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

  // Runs the SDK's commit loop to its last step, or to the watch limit, one notification per
  // step.
  return async (built: Built) => {
    if (!signer) {
      return false;
    }
    startSend(queryClient);
    let progressId: string | undefined;
    let shown: string | undefined;
    // Replaced only when its text changes, so a step every 10 s doesn't flicker it.
    const progress = (text: string) => {
      if (text === shown) return;
      if (progressId) removeNotification(progressId);
      progressId = showNotification("progress", text);
      shown = text;
    };
    // Set by the sent step, which comes once and before every pending one.
    let sentAt = 0;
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
          if (step.status === "sent") {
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
      // A declined signature ends no send: the card unlocks on its latest build, ready to sign.
      // Any other end leaves the signed build dead or spent, so it marks a send, locking the cards
      // until their fresh builds land (useConversionPreview). Busy and sent end with the outcome,
      // not with the refresh: whatever it was, the locked cards then wait for a preview.
      if (!declined) {
        markSent(queryClient);
      }
      setSend({ busy: false, sent: false });
    }
  };
}

/**
 * The build a Request or Collect button signs, with the state it came from, and whether the card
 * is locked. Tied to the direction and amount (the iCKB page is keyed by signer), so it never
 * outlives either.
 *
 * Shown: the card's previous build stays on screen until a newer one replaces it, across a state
 * refresh and a send alike, so its figures never blank. A failed build clears it, and no older one
 * comes back.
 *
 * Signable: only a shown build made on a state read begun at or after the app's last send, since
 * an older one may spend what that send spent, and never while a send runs. Otherwise the card is
 * locked, its button reading "Preparing preview..." once the send ends, until a fresh build
 * replaces the shown one: it then updates and unlocks in one step. No build runs from a send's
 * start, which cancels any running (startSend), until a state read begun after the app's last
 * send arrives; offline, or while reads fail, the card stays locked. A declined signature ends no
 * send, so the card unlocks at once on the build it showed, and a cancelled build runs again.
 */
export function useConversionPreview(
  state: ickb.State,
  direction: ickb.ConversionDirection,
  amount: bigint,
) {
  const signer = ccc.useSigner();
  const send = useSend();
  const frozen = send.busy || readMoment(state) < send.at;
  // What a locked card's button reads: the wallet until it signs, then the network while the send
  // runs; once it ends, whatever its outcome, the wait is for a fresh preview.
  const lockedLabel = send.sent ? "ickbRequest.toBeConfirmed" : send.busy ? "ickbRequest.signing" : "ickbTxInfo.previewLoading";
  // Zero collects, the same transaction from either tab, so both share one key.
  const way = amount > ccc.Zero ? direction : "ckb-to-ickb";
  const id = `${way}/${amount}`;
  const { data: shown } = useQuery({
    queryKey: ["ickbPreview", id, readMoment(state)],
    // None while frozen: while busy, since a build startSend cancelled is left without data and
    // would run again when the wallet's prompt hands the window its focus back; after a send,
    // until a read begun after it arrives, since a build on an older read is locked anyway.
    queryFn:
      signer && !frozen
        ? async () => ({
            id,
            state,
            // A build that throws is kept as a result without one, not as a query error: the
            // placeholder is the last result, so the next refresh never holds a build from
            // before it.
            built: await ickb.buildConversionTransaction(signer, state, way, amount).catch((error: unknown) => {
              console.error(error);
              return undefined;
            }),
          })
        : skipToken,
    // A build is a function of its key, whose state read is new at every refresh: rebuilding the
    // same key on focus could fail beside the build still shown.
    staleTime: Infinity,
    placeholderData: (previous) => (previous?.built && previous.id === id ? previous : undefined),
  });
  return {
    shown,
    // The shown build's read, else the card's: a build from before the last send stays locked.
    locked: send.busy || readMoment(shown?.state ?? state) < send.at,
    lockedLabel,
  };
}

/**
 * What a button reads while the shown build cannot be signed, as the button it disables says it;
 * undefined once it can. Only a build on screen is signed, so without one the button waits for
 * it. A preview that threw says so (the next state read rebuilds it), and a planning outcome
 * gives its reason. Another send holding the inputs ends by itself, so that one reads as
 * waiting, with the spinner, not as a fault.
 */
export function failureLabel(
  t: TFunction,
  shown: ReturnType<typeof useConversionPreview>["shown"],
  direction: ickb.ConversionDirection,
) {
  if (!shown) {
    return <ButtonLoadingContent>{t("ickbTxInfo.previewLoading")}</ButtonLoadingContent>;
  }
  const { built } = shown;
  if (!built) {
    return t("ickbTxInfo.previewUnavailable");
  }
  if (built.ok) {
    return undefined;
  }
  switch (built.reason) {
    case "amount-too-small":
      return t("ickbTxInfo.amountTooSmall", {
        minimum: ccc.fixedPointToString(built.minimum),
        unit: directionUnits[direction][0],
      });
    case "insufficient-ckb":
      return t("ickbTxInfo.insufficientCkb");
    case "insufficient-ickb":
      return t("ickbTxInfo.insufficientIckb");
    case "exceeds-one-transaction":
      return t("ickbTxInfo.tooBigForOne");
    case "nothing-to-collect":
      return t("ickbActiveOrders.nothingToCollect");
    case "insufficient-capacity":
      return t("ickbTxInfo.insufficientCapacity");
    case "inputs-pending":
      return <ButtonLoadingContent>{t("ickbTxInfo.inputsPending")}</ButtonLoadingContent>;
  }
}
