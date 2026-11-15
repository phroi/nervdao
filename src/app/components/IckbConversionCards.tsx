import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { ageOf, directionIcons, formatTime, readyIn } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";

/*
 * A conversion in "2 Collect" or "3 Completed": an active one is a card at full emphasis
 * carrying its live state, a settled one the same card quieter and smaller, keeping only what
 * identifies it. Both link to the transaction on the explorer, and both keep a time: when it
 * will be ready, or how long ago it was requested.
 */

const unitOf = (direction: ickb.ConversionDirection) => (direction === "ckb-to-ickb" ? "CKB" : "iCKB");
const amountOf = (amount: bigint) => formatBalance(ccc.fixedPointToString(amount));

/**
 * Both cards' top line, one component so the two cannot drift: the direction at the left, a
 * status at the right (Collect's "Ready: in 5 hours", Completed's "Requested: 11h ago"), its
 * date on hover. Where both do not fit, as "Ready: in 90 minutes" or "Requested: 11h ago" beside
 * the direction at 320px in en, the status drops under the direction at the left edge, where a
 * second line starts: justify-between puts a line's only item at its start, so no width rule is
 * needed. Hanging alone at the right edge, its line looked broken.
 */
export function ConversionTopLine({
  direction,
  status,
  title,
}: {
  direction: ickb.ConversionDirection;
  status?: string;
  title?: string;
}) {
  const { t } = useTranslation();
  const Icon = directionIcons[direction];
  return (
    <div className="flex flex-wrap justify-between items-center gap-x-3 gap-y-0.5 text-sm text-gray-400">
      <span className="flex items-center gap-1 whitespace-nowrap">
        <Icon className="w-4 h-4" />
        {t(`ickbDirection.${direction}`)}
      </span>
      {status && (
        <span className="whitespace-nowrap" title={title}>
          {status}
        </span>
      )}
    </div>
  );
}

/** An ongoing conversion: its direction and Ready on a dim line, its amount, badge and bar. */
export function IckbOngoingCard({ position }: { position: ickb.Position }) {
  const { t, i18n } = useTranslation();
  const { index } = useGetExplorerLink();
  const { txHash, direction, amount, collectable, progress, readyAt } = position;
  // Purple while all of it is on its way, emerald once all of it can be collected; partially
  // collectable fades from one into the other, its text emerald as the part Collect takes.
  const badgeColor = {
    none: "bg-purple-900 text-purple-400",
    some: "bg-linear-to-r from-purple-900 to-emerald-900 text-emerald-400",
    all: "bg-emerald-900 text-emerald-400",
  }[collectable];
  // Ready goes once all of it is collectable. The bar stays, full in the Collectable colour, so
  // every card keeps one shape and a full bar reads as done; full even where progress is short of
  // 1, as for an order no bot would fill, which is collectable all the same.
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
      <ConversionTopLine
        direction={direction}
        status={converting ? t("ickbOrderItem.estimatedFill", { date: readyIn(readyAt, i18n.language) }) : undefined}
        title={formatTime(readyAt)}
      />
      <div className="mt-1 flex flex-wrap justify-between items-center gap-x-3 gap-y-1">
        <span className="font-play text-lg font-bold text-white tabular-nums">
          {amountOf(amount)} {unitOf(direction)}
        </span>
        <span className={`whitespace-nowrap px-2 py-0.5 rounded text-xs ${badgeColor}`}>
          {t(`ickbOrderItem.${collectable}`)}
        </span>
      </div>
      <div className="mt-2 w-full bg-gray-700 rounded-full h-1">
        <div
          className={`${collectable === "none" ? "bg-purple-400" : "bg-emerald-400"} h-1 rounded-full`}
          style={{ width: `${converting ? progress * 100 : 100}%` }}
        />
      </div>
    </a>
  );
}

/**
 * A completed conversion: a Collect card with less on it, quieter and smaller, so Completed reads
 * as its settled form. The same top line, "Requested: 11h ago" in Ready's place, the request date
 * on hover; then its amount, a step smaller and gray-300 rather than white. No badge and no bar,
 * nothing being left to do with it; a fainter fill and a tighter inset than the card's keep the
 * family shape a step back.
 */
export function IckbCompletedCard({ entry }: { entry: ickb.HistoryEntry }) {
  const { t, i18n } = useTranslation();
  const { index } = useGetExplorerLink();
  const { txHash, direction, amount, timestamp } = entry;
  return (
    <a
      href={`${index}/transaction/${txHash}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-gray-800/50 rounded-lg px-3 py-2 transition-shadow hover:ring-1 hover:ring-white/20"
    >
      {/* The request's time, not the completion's, which the history does not carry: labelled
          so, as under "Completed" a bare "11h ago" would read as when it completed. */}
      <ConversionTopLine
        direction={direction}
        status={t("ickbHistoryOrders.requestedAgo", { age: ageOf(timestamp, i18n.language) })}
        title={t("ickbHistoryOrders.requested", { date: formatTime(timestamp) })}
      />
      <div className="mt-0.5 font-play font-bold text-gray-300 tabular-nums">
        {amountOf(amount)} {unitOf(direction)}
      </div>
    </a>
  );
}
