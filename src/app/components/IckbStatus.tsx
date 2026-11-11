
import { Info } from "lucide-react";
import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { formatBalance } from "@/utils/stringUtils";
import { useTranslation } from "react-i18next";


const IckbStatus: React.FC<{ state: ickb.State }> = ({ state }) => {
  const { t } = useTranslation();
  return (
    <div className="bg-gray-900 rounded-lg p-6 mb-4 mt-4">
      <h3 className="text-xl font-play font-bold mb-4">{t("ickbStatus.liquidity")}</h3>
      <div className="flex flex-col  sm:flex-row item-center justify-between ">
        <div className="bg-gray-800 relative rounded-lg p-3 pr-5 mb-2 w-full sm:w-[30%]" >
          <div className="flex justify-between items-center font-work-sans text-gray-400">
            <span>{t("ickbStatus.totalLiquidity")}</span>
          </div>
          <div className="flex justify-between items-center mt-1 font-play text-white text-lg font-bold">
            <span>{formatBalance(ccc.fixedPointToString(state.poolIckb))} iCKB</span>
          </div>
        </div>
        <div className="bg-gray-800 relative rounded-lg p-3 pr-5 mb-2  w-full sm:w-[30%]">
          <div className="flex justify-between items-center font-work-sans text-gray-400">
            <span>{t("ickbStatus.poolBalance")} <Info size={16} className="inline-block" data-tooltip-id="my-tooltip" data-tooltip-content={t("ickbStatus.poolBalanceTooltip")} /></span>
          </div>
          <div className="flex justify-between items-center mt-1 font-play text-white text-lg font-bold">
            <span>{formatBalance(ccc.fixedPointToString(state.poolCkb))} CKB</span>
          </div>
        </div>
        <div className="bg-gray-800 relative rounded-lg p-3 pr-5 mb-2 w-full sm:w-[30%]">
          <div className="flex justify-between items-center font-work-sans text-gray-400">
            <span>{t("ickbStatus.apy")}</span>
          </div>
          <div className="flex justify-between items-center mt-1 font-play text-white text-lg font-bold">
            <span>~{state.apyPercent.toFixed(2)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default IckbStatus;
