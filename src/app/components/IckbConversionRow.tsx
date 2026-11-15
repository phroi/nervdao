import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { directionIcons, formatTime, readyIn } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";

/**
 * One conversion, as "2 Collect" and "3 Completed" both list it: the Dashboard's row, an icon
 * circle beside "1000.00 iCKB to CKB" over the date it was requested, linking to its
 * transaction. The amount leads the direction label, which already starts with the spent
 * unit, so the phrase reads the same in zh ("1000.00 iCKB 兑换 CKB"). An ongoing one adds its
 * state: the badge, its Ready time and a progress bar while some of it still converts.
 */
export function IckbConversionRow({
  txHash,
  direction,
  amount,
  at,
  position,
}: {
  txHash: ccc.Hex;
  direction: ickb.ConversionDirection;
  amount: bigint;
  /** When it was requested, in unix ms. */
  at: bigint;
  /** Its state, while it is in Collect. */
  position?: Pick<ickb.Position, "collectable" | "progress" | "readyAt">;
}) {
  const { t, i18n } = useTranslation();
  const { index } = useGetExplorerLink();
  const Icon = directionIcons[direction];
  // Purple while all of it is on its way, emerald once all of it can be collected; partially
  // collectable fades from one into the other, its text emerald as the part Collect takes.
  const badgeColor = position && {
    none: "bg-purple-900 text-purple-400",
    some: "bg-linear-to-r from-purple-900 to-emerald-900 text-emerald-400",
    all: "bg-emerald-900 text-emerald-400",
  }[position.collectable];
  // Ready and the bar go once all of it is collectable: a full bar would repeat the badge, and
  // an order no bot would fill is collectable with its bar short of full.
  const converting = position && position.collectable !== "all";

  return (
    <a
      href={`${index}/transaction/${txHash}`}
      target="_blank"
      rel="noopener noreferrer"
      className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-0.5 py-2 rounded-lg px-2 -mx-2 transition-colors hover:bg-white/5"
    >
      {/* The Dashboard's 32px circle on the selected direction tab's fill. */}
      <div className="row-span-2 self-start mt-0.5 bg-btn-gradient text-gray-800 rounded-full p-[5px]">
        <Icon className="w-[22px] h-[22px]" />
      </div>
      {/* From sm the state sits right of the phrase and the date; on a phone it takes a line of
          its own under them, so the phrase and the date keep the row's width. */}
      <p className="col-span-2 sm:col-span-1 text-white font-work-sans text-body-2 tabular-nums">
        {formatBalance(ccc.fixedPointToString(amount))} {t(`ickbDirection.${direction}`)}
      </p>
      {position && (
        <span className={`row-start-3 col-start-2 sm:row-start-1 sm:col-start-3 justify-self-start sm:justify-self-end mt-1 sm:mt-0 whitespace-nowrap px-2 py-0.5 rounded text-xs ${badgeColor}`}>
          {t(`ickbOrderItem.${position.collectable}`)}
        </span>
      )}
      <p className="col-start-2 col-span-2 sm:col-span-1 text-gray-400 font-work-sans text-sm">{formatTime(at)}</p>
      {converting && (
        <p
          className="row-start-3 col-start-3 sm:row-start-2 justify-self-end self-end whitespace-nowrap text-gray-400 font-work-sans text-sm"
          title={formatTime(position.readyAt)}
        >
          {t("ickbOrderItem.estimatedFill", { date: readyIn(position.readyAt, i18n.language) })}
        </p>
      )}
      {converting && (
        <div className="col-start-2 col-span-2 mt-1.5 w-full bg-gray-700 rounded-full h-1">
          <div
            className={`${position.collectable === "none" ? "bg-purple-400" : "bg-emerald-400"} h-1 rounded-full`}
            style={{ width: `${position.progress * 100}%` }}
          />
        </div>
      )}
    </a>
  );
}
