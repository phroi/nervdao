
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
  // Full-width tiles as in the Dashboard profile: three side by side wrapped their figures.
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-xl font-play font-bold mb-4">{t("ickbStatus.liquidity")}</h3>
      {tiles.map(({ label, tooltip, value }) => (
        <div key={label} className="bg-gray-800 relative rounded-lg p-3 mb-2">
          <div className="flex items-center font-work-sans text-gray-400">
            {label}
            {tooltip && (
              <Info size={16} className="ml-1 inline-block" data-tooltip-id="my-tooltip" data-tooltip-content={tooltip} />
            )}
          </div>
          <div className="mt-1 font-play text-white text-lg font-bold">{value}</div>
        </div>
      ))}
    </div>
  );
}

export default IckbStatus;
