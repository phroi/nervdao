import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { formatBalance } from "@/utils/stringUtils";
import { directionIcons, formatTime, readyIn } from "@/cores/ickb";

/** One conversion still in progress, until all of it is collected. */
export function IckbConvertingItem({
  position: { direction, amount, progress, collectable, createdAt, readyAt },
}: {
  position: ickb.Position;
}) {
  const { t, i18n } = useTranslation();
  const Icon = directionIcons[direction];
  // Styled as the Dashboard's DaoCard: purple while all of it is on its way, emerald once all
  // of it can be collected. Partially collectable is both at once, a badge fading from
  // Converting's purple into Collectable's emerald, its text emerald as the part Collect takes.
  const [badgeColor, barColor] = {
    none: ["bg-purple-900 text-purple-400", "bg-purple-400"],
    some: ["bg-linear-to-r from-purple-900 to-emerald-900 text-emerald-400", "bg-emerald-400"],
    all: ["bg-emerald-900 text-emerald-400", "bg-emerald-400"],
  }[collectable];

  return (
    <div className="bg-gray-900 rounded-lg p-4 w-full border border-gray-400">
      <div className="flex justify-between items-center mb-1">
        <span className="flex items-center text-gray-400 text-sm">
          <Icon className="w-4 h-4 mr-1" />
          {t(`ickbDirection.${direction}`)}
        </span>
        <span className={`px-2 py-0.5 rounded text-xs ${badgeColor}`}>
          {t(`ickbOrderItem.${collectable}`)}
        </span>
      </div>
      <div className="text-2xl font-bold text-white mb-4">
        {formatBalance(ccc.fixedPointToString(amount))}{" "}
        {direction === "ckb-to-ickb" ? "CKB" : "iCKB"}
      </div>
      {/* DaoCard's cycle row over its bar: when it began on the left, when it is ready on the right. */}
      <div className="flex flex-wrap justify-between items-center gap-x-4 mb-1 text-sm text-gray-400">
        <span>{formatTime(createdAt)}</span>
        {/* The Ready date stays until the last part is collectable. Progress can stay below 1 for
            a collectable order no bot would fill, so the gate is the state, not the bar. */}
        {collectable !== "all" && (
          <span title={formatTime(readyAt)}>
            {t("ickbOrderItem.estimatedFill", { date: readyIn(readyAt, i18n.language) })}
          </span>
        )}
      </div>
      <div className="w-full bg-gray-700 rounded-full h-1">
        <div
          className={`${barColor} h-1 rounded-full`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
