import React, { useId } from "react";
import { createPortal } from "react-dom";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useQuery } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { Tooltip } from "react-tooltip";
import { useTranslation } from "react-i18next";
import { ickbStateOptions } from "@/cores/ickb";
import { figureText } from "@/cores/ickbFigures";
import IckbInfo from "./IckbInfo";
import { InfoIcon } from "./InfoIcon";
import { tooltipLook } from "./tooltipLook";

/**
 * The pool's TVL and APY. TVL is compact, as a headline figure of 10^5 to 10^8 CKB reads best,
 * with the page's two decimals; its tooltip gives the exact amount.
 */
export function IckbStats({ state, className }: { state: ickb.State; className: string }) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const tvl = new Intl.NumberFormat(i18n.language, {
    notation: "compact",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(ccc.fixedPointToString(state.poolCkb)));
  // Opens on click, as InfoIcon's, so a tap opens it on a phone. Its text names the icon too.
  const stat = (key: string, label: string, value: string, tooltip: string) => (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      <span className="flex items-center gap-1 font-work-sans text-sm font-normal text-gray-400">
        {label}
        <button type="button" aria-label={tooltip} data-tooltip-id={id + key}>
          <Info aria-hidden size={16} className="cursor-pointer" />
        </button>
      </span>
      <span className="font-play font-bold text-xl text-white tabular-nums">{value}</span>
      {/* In the body, as InfoIcon's: inside the title it would take the heading's font. */}
      {createPortal(
        <Tooltip
          id={id + key}
          openOnClick
          place="bottom-start"
          {...tooltipLook}
          style={{ ...tooltipLook.style, maxWidth: "min(20rem, calc(100vw - 16px))" }}
        >
          {tooltip}
        </Tooltip>,
        document.body,
      )}
    </span>
  );
  return (
    <span className={`items-baseline gap-x-4 gap-y-1 flex-wrap ${className}`}>
      {stat("tvl", t("ickbTvl.label"), `${tvl} CKB`, t("ickbTvl.tooltip", { amount: figureText(state.poolCkb) }))}
      {stat("apy", t("dashboardProfile.apy"), `~${state.apyPercent.toFixed(2)}%`, t("ickbApy.tooltip"))}
    </span>
  );
}

/** The iCKB page's title: its name and info, and from lg the pool's figures beside them. */
export function IckbTitle() {
  const { t } = useTranslation();
  // Watches the state the iCKB page polls without fetching: that page owns its reads.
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
