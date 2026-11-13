import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { formatBalance } from "@/utils/stringUtils";

export function IckbOrderItem({
  order,
  state,
}: {
  order: ickb.OrderGroup;
  state: ickb.State;
}) {
  const { t } = useTranslation();
  const isCkb2Udt = order.order.data.info.isCkb2Udt();
  // What the order offered when minted: its origin, since every fill replaces the order cell.
  const offered = isCkb2Udt
    ? order.origin.ckbUnoccupied
    : order.origin.udtValue;
  const { createdAt, readyAt } = ickb.datesOf(state, order);
  const isReady = readyAt <= state.tip.timestamp;

  // Styled as the Dashboard's DaoCard: emerald for funds to collect, purple for funds on their way.
  return (
    <div className="bg-gray-900 rounded-lg p-4 w-full border border-gray-400">
      <div className="flex justify-between items-center mb-1">
        <span className="text-gray-400 text-sm">
          {isCkb2Udt
            ? t("ickbOrderItem.youSwap")
            : t("ickbOrderItem.youWithdraw")}
        </span>
        {isReady ? (
          <span className="px-2 py-0.5 rounded text-xs bg-emerald-900 text-emerald-400">
            {t("ickbOrderItem.completed")}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded text-xs bg-purple-900 text-purple-400">
            {t("ickbOrderItem.pending")}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white mb-4">
        {formatBalance(ccc.fixedPointToString(offered))}
        {isCkb2Udt ? " CKB" : " iCKB"}
      </div>
      <p className="text-sm text-gray-400 mb-1">
        {isCkb2Udt
          ? t("ickbOrderItem.swapCkbToIckb")
          : t("ickbOrderItem.withdrawCkbFromIckb")}
      </p>
      {/* DaoCard's cycle row: when it began on the left, when it is ready on the right. */}
      <div className="flex flex-wrap justify-between items-center gap-x-4 text-sm text-gray-400">
        <span>{new Date(Number(createdAt)).toLocaleString()}</span>
        {!isReady && (
          <span>
            {t("ickbOrderItem.estimatedFill", {
              date: new Date(Number(readyAt)).toLocaleString(),
            })}
          </span>
        )}
      </div>
    </div>
  );
}
