
import { Info } from "lucide-react";
import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { formatBalance } from "@/utils/stringUtils";
import { useTranslation } from "react-i18next";
import { Amount } from "./Amount";


const IckbStatus: React.FC<{ state: ickb.State }> = ({ state }) => {
  const { t } = useTranslation();
  const rows = [
    {
      label: t("ickbStatus.totalLiquidity"),
      value: <Amount value={formatBalance(ccc.fixedPointToString(state.poolIckb))} unit="iCKB" />,
    },
    {
      label: t("ickbStatus.poolBalance"),
      tooltip: t("ickbStatus.poolBalanceTooltip"),
      value: <Amount value={formatBalance(ccc.fixedPointToString(state.poolCkb))} unit="CKB" />,
    },
    { label: t("ickbStatus.apy"), value: <span className="tabular-nums">~{state.apyPercent.toFixed(2)}%</span> },
  ];
  // The conversion form's Rate and You'll receive rows: one line per figure, label left, value right.
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-xl font-play font-bold mb-4">{t("ickbStatus.liquidity")}</h3>
      <div className="space-y-2">
        {rows.map(({ label, tooltip, value }) => (
          <div key={label} className="flex justify-between gap-4">
            <span className="flex items-center">
              {label}
              {tooltip && (
                <Info size={16} className="ml-1 inline-block" data-tooltip-id="my-tooltip" data-tooltip-content={tooltip} />
              )}
            </span>
            {value}
          </div>
        ))}
      </div>
    </div>
  );
}

export default IckbStatus;
