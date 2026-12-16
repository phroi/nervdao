'use client'
import React from "react";
import IckbForm from "./IckbForm";
import SkeletonLoader from "./SkeletonLoader";
import { useTranslation } from "react-i18next";
import { useIckbState } from "@/cores/ickb";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import { formatBalance } from "@/utils/stringUtils";

/**
 * The pool's TVL and APY, a row above the cards. TVL is compact, as a headline figure of 10^5 to
 * 10^8 CKB reads best, with the page's two decimals; its tooltip gives the exact amount.
 */
function IckbStats({ state }: { state: ickb.State }) {
  const { t, i18n } = useTranslation();
  const tvl = new Intl.NumberFormat(i18n.language, {
    notation: "compact",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(ccc.fixedPointToString(state.poolCkb)));
  const stat = (label: string, value: string, tooltip?: string) => (
    <span className="flex items-baseline gap-2 whitespace-nowrap cursor-default" data-tooltip-id={tooltip}>
      <span className="font-work-sans text-sm font-normal text-gray-400">{label}</span>
      <span className="font-play font-bold text-xl text-white tabular-nums">{value}</span>
    </span>
  );
  return (
    <>
      <span className="flex items-baseline gap-x-4 gap-y-1 flex-wrap -mt-1 mb-4">
        {stat(t("ickbTvl.label"), `${tvl} CKB`, "tvl-tooltip")}
        {stat(t("dashboardProfile.apy"), `~${state.apyPercent.toFixed(2)}%`)}
      </span>
      <Tooltip
        id="tvl-tooltip"
        place="bottom-start"
        {...tooltipLook}
        style={{ ...tooltipLook.style, maxWidth: "20rem" }}
      >
        {t("ickbTvl.tooltip", { amount: formatBalance(ccc.fixedPointToString(state.poolCkb)) })}
      </Tooltip>
    </>
  );
}

const Ickb: React.FC = () => {
  const { data: state, isError } = useIckbState();
  const { t } = useTranslation();
  // A grid from 2xl, so IckbForm's three columns come out equal: as flex items the form card,
  // the only one with its own padding, ended up that much wider.
  return (
    <>
      {state && <IckbStats state={state} />}
      <div className="flex flex-col flex-grow lg:flex-row lg:items-stretch gap-6 2xl:grid 2xl:grid-cols-3 2xl:items-start">
        {state ? <IckbForm state={state} /> : isError ? (
          <div className="h-full w-full flex items-center justify-center">
            <p className="text-gray-400">{t("ickbForm.stateError")}</p>
          </div>
        ) : (
          // One skeleton per IckbForm card, in its columns, as DashboardProfile's.
          <>
            <div className="flex flex-col flex-1">
              <SkeletonLoader showHeader={false} itemCount={4} />
            </div>
            <div className="space-y-6 flex flex-col flex-1 2xl:contents">
              <SkeletonLoader showHeader={false} itemCount={1} />
              <SkeletonLoader showHeader={false} itemCount={3} />
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default Ickb;
