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

  return (
    <div className="bg-gray-800 rounded-lg p-4 ">
      <div className="flex items-center justify-between">
        <span className="text-white text-body-2">
          {isCkb2Udt
            ? t("ickbOrderItem.youSwap")
            : t("ickbOrderItem.youWithdraw")}
        </span>
        {isReady ? (
          <span className="px-2 py-0.5 rounded text-xs bg-green-500/[.12] text-green-500">
            {t("ickbOrderItem.completed")}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded text-xs bg-yellow-500/[.12] text-yellow-500">
            {t("ickbOrderItem.pending")}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white mb-4">
        {formatBalance(ccc.fixedPointToString(offered))}
        {isCkb2Udt ? " CKB" : " iCKB"}
      </div>
      <div className="divide-y divide-white-200">
        <p className="text-white font-work-sans mb-2 flex items-center">
          {isCkb2Udt
            ? t("ickbOrderItem.swapCkbToIckb")
            : t("ickbOrderItem.withdrawCkbFromIckb")}
        </p>
        <p className="text-gray-400 font-work-sans  pt-2 text-sm">
          {new Date(Number(createdAt)).toLocaleString()}
          {!isReady && (
            <>
              <br />
              {t("ickbOrderItem.estimatedFill", {
                date: new Date(Number(readyAt)).toLocaleString(),
              })}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
