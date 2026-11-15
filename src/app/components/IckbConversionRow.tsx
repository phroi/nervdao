import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { ageOf, directionIcons, formatTime, readyIn } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";

/*
 * A conversion in "2 Collect" or "3 Completed", in the owner's model of T3 Code's threads: an
 * active one is a card at full emphasis carrying its live state, a settled one a muted line
 * keeping only what identifies it. Both link to the transaction on the explorer, and both keep
 * a time at the right: when it will be ready, or how long ago it was requested.
 */

const unitOf = (direction: ickb.ConversionDirection) => (direction === "ckb-to-ickb" ? "CKB" : "iCKB");
const amountOf = (amount: bigint) => formatBalance(ccc.fixedPointToString(amount));

/** An ongoing conversion: its direction and Ready on a dim line, its amount, badge and bar. */
export function IckbOngoingCard({ position }: { position: ickb.Position }) {
  const { t, i18n } = useTranslation();
  const { index } = useGetExplorerLink();
  const { txHash, direction, amount, collectable, progress, readyAt } = position;
  const Icon = directionIcons[direction];
  // Purple while all of it is on its way, emerald once all of it can be collected; partially
  // collectable fades from one into the other, its text emerald as the part Collect takes.
  const badgeColor = {
    none: "bg-purple-900 text-purple-400",
    some: "bg-linear-to-r from-purple-900 to-emerald-900 text-emerald-400",
    all: "bg-emerald-900 text-emerald-400",
  }[collectable];
  // Ready and the bar go once all of it is collectable: a full bar would repeat the badge, and
  // an order no bot would fill is collectable with its bar short of full.
  const converting = collectable !== "all";

  return (
    // The Dashboard tiles' lighter fill; hover rings it rather than lightening it, so its dim
    // text keeps its contrast.
    <a
      href={`${index}/transaction/${txHash}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-gray-800 rounded-lg p-3 transition-shadow hover:ring-1 hover:ring-white/20"
    >
      {/* Wraps as the amount line does: "Ready: in 90 minutes" beside "iCKB to CKB" outgrows a
          320px card, and then Ready keeps the right edge on a line of its own. */}
      <div className="flex flex-wrap justify-between items-center gap-x-3 gap-y-0.5 text-sm text-gray-400">
        <span className="flex items-center gap-1 whitespace-nowrap">
          <Icon className="w-4 h-4" />
          {t(`ickbDirection.${direction}`)}
        </span>
        {converting && (
          <span className="ml-auto whitespace-nowrap" title={formatTime(readyAt)}>
            {t("ickbOrderItem.estimatedFill", { date: readyIn(readyAt, i18n.language) })}
          </span>
        )}
      </div>
      <div className="mt-1 flex flex-wrap justify-between items-center gap-x-3 gap-y-1">
        <span className="font-play text-lg font-bold text-white tabular-nums">
          {amountOf(amount)} {unitOf(direction)}
        </span>
        <span className={`whitespace-nowrap px-2 py-0.5 rounded text-xs ${badgeColor}`}>
          {t(`ickbOrderItem.${collectable}`)}
        </span>
      </div>
      {converting && (
        <div className="mt-2 w-full bg-gray-700 rounded-full h-1">
          <div
            className={`${collectable === "none" ? "bg-purple-400" : "bg-emerald-400"} h-1 rounded-full`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </a>
  );
}

/**
 * The columns a list of IckbSettledRow lays out on, each row a subgrid of them, so every line
 * agrees: from sm the icon; the amount, right-aligned with tabular figures in a column as wide as
 * the widest amount shown, so the points line up; the direction, starting at one x on every line
 * and taking the slack; the age at the right. A phone drops the icon, and with it its column.
 */
export const settledColumns =
  "grid grid-cols-[auto_auto_minmax(0,1fr)_auto] max-sm:grid-cols-[auto_minmax(0,1fr)_auto] gap-x-1.5";

/**
 * A completed conversion on one muted line: a small icon, "39.22 iCKB to CKB" (the amount leads
 * the direction label, which starts with the spent unit, so zh reads "39.22 iCKB 兑换 CKB"), and
 * how long ago it was requested at the right, the request date on hover. Its cells sit on the
 * list's settledColumns, the link spanning them all, so hover and click cover the whole line.
 */
export function IckbSettledRow({ entry }: { entry: ickb.HistoryEntry }) {
  const { t, i18n } = useTranslation();
  const { index } = useGetExplorerLink();
  const { txHash, direction, amount, timestamp } = entry;
  const Icon = directionIcons[direction];
  return (
    <a
      href={`${index}/transaction/${txHash}`}
      target="_blank"
      rel="noopener noreferrer"
      className="col-span-full grid grid-cols-subgrid items-center py-1.5 px-2 -mx-2 rounded-lg transition-colors hover:bg-white/5 text-sm sm:text-base text-gray-300"
    >
      {/* From sm only: on a phone its phrase already names the direction, and the 24px let the
          longest zh phrase ("1804898.88 CKB 兑换 iCKB") keep one line at 320px. */}
      <Icon className="hidden sm:block w-4 h-4 text-gray-400" />
      <span className="text-right tabular-nums">{amountOf(amount)}</span>
      <span>{t(`ickbDirection.${direction}`)}</span>
      {/* The request's time, not the completion's, which the history does not carry: the hover
          and Completed's info say so. */}
      <span
        className="text-right whitespace-nowrap text-sm text-gray-400"
        title={t("ickbHistoryOrders.requested", { date: formatTime(timestamp) })}
      >
        {ageOf(timestamp, i18n.language)}
      </span>
    </a>
  );
}
