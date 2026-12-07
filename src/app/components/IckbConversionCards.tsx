import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { ageOf, directionIcons, directionUnits, formatTime, readyIn } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";

const amountOf = (amount: bigint) => formatBalance(ccc.fixedPointToString(amount));

/**
 * Both cards' top line: direction, then a status with its date on hover, which wraps to the left
 * edge where both do not fit, as justify-between starts a line's only item.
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

/** A conversion in "2 Collect", at full emphasis with its live state. */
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
  // every card keeps one shape: the SDK counts a collectable part as done.
  const ready = position.collectable === "all" ? undefined : position;

  return (
    // The Dashboard tiles' fill; hover rings rather than lightens it, so dim text keeps contrast.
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
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </a>
  );
}

/** A conversion in "3 Completed": quieter, keeping only what identifies it. */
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
