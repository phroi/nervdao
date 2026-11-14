
import { Info } from "lucide-react";
import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { formatBalance } from "@/utils/stringUtils";
import { useTranslation } from "react-i18next";


const IckbStatus: React.FC<{ state: ickb.State }> = ({ state }) => {
  const { t } = useTranslation();
  const tiles = [
    {
      label: t("ickbStatus.totalLiquidity"),
      value: `${formatBalance(ccc.fixedPointToString(state.poolIckb))} iCKB`,
    },
    {
      label: t("ickbStatus.poolBalance"),
      tooltip: t("ickbStatus.poolBalanceTooltip"),
      value: `${formatBalance(ccc.fixedPointToString(state.poolCkb))} CKB`,
    },
    { label: t("ickbStatus.apy"), value: `~${state.apyPercent.toFixed(2)}%` },
  ];
  // The Dashboard profile's tiles, one figure each under its label. They give the column
  // beside Converting and History its weight; the card ends at its content rather than
  // stretching to the column's foot, which on a tall window left it mostly empty.
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-xl font-play font-bold mb-4">{t("ickbStatus.liquidity")}</h3>
      <div className="space-y-2">
      {tiles.map(({ label, tooltip, value }) => (
        <div key={label} className="bg-gray-800 rounded-lg p-3">
          <span className="flex items-center font-work-sans text-gray-400">
            {label}
            {tooltip && (
              <Info size={16} className="ml-1" data-tooltip-id="my-tooltip" data-tooltip-content={tooltip} />
            )}
          </span>
          <p className="mt-1 font-play text-white text-lg font-bold">{value}</p>
        </div>
      ))}
      </div>
    </div>
  );
}

export default IckbStatus;
