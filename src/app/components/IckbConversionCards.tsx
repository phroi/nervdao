import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { ageOf, directionIcons, directionUnits, formatTime, readyIn } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";

/*
 * A conversion in "2 Collect" or "3 Completed": an active one is a card at full emphasis
 * carrying its live state, a settled one the same card quieter and smaller, keeping only what
 * identifies it. Both link to the transaction on the explorer, and both keep a time: when it
 * will be ready, or how long ago it was requested.
 */

const amountOf = (amount: bigint) => formatBalance(ccc.fixedPointToString(amount));

/**
 * Both cards' top line: the direction at the left, a status at the right, its date on hover.
 * Where both do not fit, the status wraps under the direction to the left edge, since
 * justify-between puts a line's only item at its start.
 */
function ConversionTopLine({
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
  const { txHash, direction, amount, collectable, progress } = position;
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
  const ready = position.collectable === "all" ? undefined : position;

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
        status={
          ready &&
          t("ickbOrderItem.ready", {
            date: readyIn(ready.readyAt, i18n.language) ?? t(ready.isLate ? "ickbOrderItem.late" : "ickbOrderItem.anyMoment"),
          })
        }
        title={ready && formatTime(ready.readyAt)}
      />
      <div className="mt-1 flex flex-wrap justify-between items-center gap-x-3 gap-y-1">
        <span className="font-play text-lg font-bold text-white tabular-nums">
          {amountOf(amount)} {directionUnits[direction][0]}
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

/** A completed conversion: no badge and no bar, nothing being left to do with it. */
export function IckbCompletedCard({ entry }: { entry: ickb.HistoryEntry }) {
  const { t, i18n } = useTranslation();
  const { index } = useGetExplorerLink();
  const { txHash, direction, amount, createdAt } = entry;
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
        status={t("ickbHistoryOrders.requestedAgo", { age: ageOf(createdAt, i18n.language) })}
        title={formatTime(createdAt)}
      />
      <div className="mt-0.5 font-play font-bold text-gray-300 tabular-nums">
        {amountOf(amount)} {directionUnits[direction][0]}
      </div>
    </a>
  );
}
