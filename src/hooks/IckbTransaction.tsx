"use client";

import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { useNotification } from "@/context/NotificationProvider";
import { directionUnits, readMoment, refreshIckb, setSend, startSend, useSend } from "@/cores/ickb";
import type { TFunction } from "i18next";
import { ButtonLoadingContent } from "@/app/components/ButtonLoadingContent";
import { formatError } from "@/utils/errorUtils";
import { exactText } from "@/cores/ickbFigures";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { truncateString } from "@/utils/stringUtils";

// How long the watch waits after the send before it unlocks the app. The SDK has no timeout of
// its own: breaking its loop cancels.
const WATCH_LIMIT_MS = 10 * 60 * 1000;

type Built = Extract<ickb.ConversionTransactionResult, { ok: true }>;

/**
 * Signs, sends and watches a shown build (startSend). True once committed, or still pending at
 * the watch limit; otherwise false, so the form keeps its amount for another try. A reload drops
 * the watch, and the next build uses committed cells.
 */
export function useConvert() {
  const signer = ccc.useSigner();
  const { t } = useTranslation();
  const { showNotification, removeNotification } = useNotification();
  const { explorerTransaction } = useGetExplorerLink();
  // The hash shortened, so 66 characters don't fill the toast, and linked to the explorer.
  const withTx = (key: string, hash: string) => (
    <Trans
      i18nKey={key}
      values={{ hash: truncateString(hash, 6, 4) }}
      components={{ tx: explorerTransaction(hash) }}
    />
  );

  return async (built: Built) => {
    if (!signer) {
      return false;
    }
    startSend();
    let progressId: string | undefined;
    // Shown once, at the sent step: every later pending step reads the same, so it doesn't
    // flicker every 10 s.
    const progress = (hash: string) => {
      progressId ??= showNotification("progress", withTx("ickbTx.pending", hash));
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
          // A collection is done once confirmed; a conversion request has only started converting.
          const key = built.conversionKind === "collect-only" ? "ickbTx.collected" : "ickbTx.confirmed";
          showNotification("success", withTx(key, hash));
        } else if (step.ok) {
          if (step.status === "sent") {
            sentAt = Date.now();
            setSend({ sent: true });
          }
          // A cause is a broadcast or read the SDK retries itself: logged, not shown, since the
          // transaction may still confirm. The wait links the hash from the sent step on, so a
          // user who reloads a send that never ends can still look it up.
          if (step.cause) {
            console.warn("iCKB transaction retrying:", step.cause);
          }
          progress(hash);
          if (Date.now() - sentAt >= WATCH_LIMIT_MS) {
            showNotification("warning", withTx("ickbTx.stillPending", hash));
            wentThrough = true;
            break;
          }
        } else if (step.reason === "inputs-pending") {
          // Nothing was signed, but the build is dead: refreshIckb below rebuilds it on a fresh
          // read, which reads as this same wait until the other send settles.
          showNotification("info", t("ickbTxInfo.inputsPending"));
        } else if (step.reason === "not-signed") {
          declined = true;
          // Shown and logged: a decline cannot be told from a wallet that failed, and the log
          // reaches a developer whatever the user reports.
          console.warn("iCKB transaction not signed:", step.cause);
          showNotification(
            "info",
            t("ickbTx.notSigned", { error: formatError(step.cause) }),
          );
        } else if (step.reason === "expired") {
          showNotification("error", t("ickbTx.expired"));
        } else if (step.reason === "abandoned") {
          showNotification("error", withTx("ickbTx.abandoned", hash));
        } else if (step.reason === "rejected") {
          // The cause's message is a sentence of its own, as it came: a message part, not an
          // interpolation, which this app's i18n would parse as markup. Logged too, since the
          // message keeps only its text, not the node's raw reason.
          if (step.cause) {
            console.error("iCKB transaction rejected:", step.cause);
          }
          showNotification("error", withTx("ickbTx.rejected", hash), step.cause?.message);
        } else {
          // A reason a new SDK adds fails the type check here, not as a rejection.
          step.reason satisfies never;
        }
      }
      return wentThrough;
    } catch (error) {
      // A defect, such as a node that cannot answer; the SDK throws only before the broadcast.
      console.error("iCKB transaction failed:", error);
      showNotification("error", t("ickbTx.unexpectedError"));
      return false;
    } finally {
      if (progressId) removeNotification(progressId);
      // Any end but a decline leaves the build spent or dead (refreshIckb).
      if (!declined) {
        refreshIckb();
      }
      setSend({ busy: false, sent: false });
    }
  };
}

/**
 * The build a Request or Collect button signs, with the state it came from, and whether the card
 * is locked (the send store's account in cores/ickb). A build stays shown until a newer one for
 * the same direction and amount replaces it, so its figures never blank; a failed build clears
 * it, and no older one comes back.
 */
export function useConversionPreview(
  state: ickb.State,
  direction: ickb.ConversionDirection,
  amount: bigint,
) {
  const signer = ccc.useSigner();
  const send = useSend();
  const frozen = send.busy || readMoment(state) < send.at;
  const lockedLabel = send.sent ? "ickbRequest.toBeConfirmed" : send.busy ? "ickbRequest.signing" : "ickbTxInfo.previewLoading";
  // Zero collects, the same transaction from either tab, so both share one key.
  const way = amount > ccc.Zero ? direction : "ckb-to-ickb";
  const id = `${way}/${amount}`;
  const { data: shown } = useQuery({
    queryKey: ["ickbPreview", id, readMoment(state)],
    // None while frozen. Busy counts too: a build startSend cancelled has no data, and would run
    // again when the wallet's prompt hands the window its focus back.
    queryFn:
      signer && !frozen
        ? async () => ({
            id,
            state,
            // Kept as a result without a build, not a query error, so the next refresh's
            // placeholder never brings back a build from before it.
            built: await ickb.buildConversionTransaction(signer, state, way, amount).catch((error: unknown) => {
              console.error(error);
              return undefined;
            }),
          })
        : skipToken,
    // A build is a function of its key; rebuilding it on focus could fail beside the one shown.
    staleTime: Infinity,
    placeholderData: (previous) => (previous?.built && previous.id === id ? previous : undefined),
  });
  return {
    shown,
    locked: send.busy || readMoment(shown?.state ?? state) < send.at,
    lockedLabel,
  };
}

/**
 * What a button reads while its shown build cannot be signed, undefined once it can: a wait for a
 * build, since only a shown one is signed; a preview that threw (the next read rebuilds it); or
 * the build's reason. Inputs another send holds free up by themselves, so that reason reads as a
 * wait, not a fault.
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
        minimum: exactText(roundToTwoDigits(built.minimum, true)),
        unit: directionUnits[direction][0],
      });
    case "insufficient-ckb":
      return t("ickbTxInfo.insufficientCkb");
    case "insufficient-ickb":
      return t("ickbTxInfo.insufficientIckb");
    case "exceeds-one-transaction":
      // iCKB Max is exactly the bound the SDK checks, so it names the bound, rounded down so
      // it still holds.
      return t("ickbTxInfo.exceedsOneTransaction", {
        max: exactText(roundToTwoDigits(shown.state.ickbConvertible, false)),
      });
    case "exceeds-buy-limit": {
      // Max stops at the buy limit and always builds, so it names the bound. At zero, the
      // wallet's own buys still filling take the whole limit, and only their fills free it.
      const max = roundToTwoDigits(shown.state.ckbConvertible, false);
      return max > BigInt(0)
        ? t("ickbTxInfo.exceedsBuyLimit", { max: exactText(max) })
        : t("ickbTxInfo.waitForOwnBuys");
    }
    case "nothing-to-collect":
      return t("ickbActiveOrders.nothingToCollect");
    case "insufficient-capacity":
      return t("ickbTxInfo.insufficientCapacity");
    case "inputs-pending":
      return <ButtonLoadingContent>{t("ickbTxInfo.inputsPending")}</ButtonLoadingContent>;
    default:
      // A reason a new SDK adds fails the type check here, not as a button with no reason.
      return built satisfies never;
  }
}

/** Two significant digits, a minimum rounded up and a Max down, so the figure reads round and holds. */
function roundToTwoDigits(amount: bigint, up: boolean): bigint {
  // BigInt(10), not a literal: the ES2017 target has none.
  const unit = BigInt(10) ** BigInt(Math.max(amount.toString().length - 2, 0));
  return ((amount + (up ? unit - BigInt(1) : BigInt(0))) / unit) * unit;
}
