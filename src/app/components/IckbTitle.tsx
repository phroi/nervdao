import React, { useId } from "react";
import { createPortal } from "react-dom";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useQuery } from "@tanstack/react-query";
import { Tooltip } from "react-tooltip";
import { useTranslation } from "react-i18next";
import { ickbStateOptions } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";
import IckbInfo from "./IckbInfo";
import { InfoIcon } from "./InfoIcon";
import { tooltipLook } from "./tooltipLook";

/**
 * The pool's TVL and APY. TVL is compact, as a headline figure of 10^5 to 10^8 CKB reads best,
 * with the page's two decimals; its tooltip gives the exact amount.
 */
export function IckbStats({ state, className }: { state: ickb.State; className: string }) {
  const { t, i18n } = useTranslation();
  const tooltipId = useId();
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
    <span className={`items-baseline gap-x-4 gap-y-1 flex-wrap ${className}`}>
      {stat(t("ickbTvl.label"), `${tvl} CKB`, tooltipId)}
      {stat(t("dashboardProfile.apy"), `~${state.apyPercent.toFixed(2)}%`)}
      {/* In the body, as InfoIcon's: inside the title it would take the heading's font. */}
      {createPortal(
        <Tooltip
          id={tooltipId}
          place="bottom-start"
          {...tooltipLook}
          style={{ ...tooltipLook.style, maxWidth: "20rem" }}
        >
          {t("ickbTvl.tooltip", { amount: formatBalance(ccc.fixedPointToString(state.poolCkb)) })}
        </Tooltip>,
        document.body,
      )}
    </span>
  );
}

/** The iCKB page's title: its name and info, and from lg the pool's figures beside them. */
export function IckbTitle() {
  const { t } = useTranslation();
  // Watches the state the iCKB page polls without fetching, which would double the reads.
  const { data: state } = useQuery({ ...ickbStateOptions(ccc.useSigner()), enabled: false });
  return (
    <span className="flex items-center gap-x-4">
      <span className="flex items-center gap-1">
        iCKB
        <InfoIcon
          place="bottom-start"
          info={IckbInfo({
            whatIsIckb: t("ickbInfo.whatIsIckb"),
            desc: t("ickbInfo.desc"),
            fasterWithdrawals: t("ickbInfo.fasterWithdrawals"),
            fasterWithdrawalsDesc: t("ickbInfo.fasterWithdrawalsDesc"),
            greaterLiquidity: t("ickbInfo.greaterLiquidity"),
            greaterLiquidityDesc: t("ickbInfo.greaterLiquidityDesc"),
            learnMore: t("ickbInfo.learnMore"),
          })}
        />
      </span>
      {state && <IckbStats state={state} className="hidden lg:flex border-l border-white/20 pl-4" />}
    </span>
  );
}
