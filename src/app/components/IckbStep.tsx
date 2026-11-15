import React, { useState } from "react";
import { Info } from "lucide-react";
import { Tooltip } from "react-tooltip";
import { useTranslation } from "react-i18next";
import { tooltipLook } from "./tooltipLook";
import { IckbModal } from "./IckbModal";

/**
 * A phase card's heading: 1 Request on the form, 2 Collect on the ongoing conversions,
 * 3 Completed on the done ones. The phase number sits in a tinted cyan disc as the Nervos DAO
 * cards' Deposited badge; screen readers hear "Step n: name". An info icon opens `info` when
 * given: a tooltip from sm, a modal on a phone.
 */
export function IckbStep({
  n,
  info,
  className = "",
}: {
  n: 1 | 2 | 3;
  info?: React.JSX.Element;
  className?: string;
}) {
  const { t } = useTranslation();
  const [infoOpen, setInfoOpen] = useState(false);
  const id = `step-${n}-info`;
  return (
    <>
      <h3 className={`flex items-center gap-2 font-play text-xl font-bold ${className}`}>
        <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-900 text-sm text-cyan-400">
          {n}
        </span>
        <span className="sr-only">{t("ickbStep.step", { n })}:</span>
        {t(`ickbStep.${(["request", "collect", "completed"] as const)[n - 1]}`)}
        {info && (
          <>
            <a className="hidden sm:flex" data-tooltip-id={id}>
              <Info className="w-5 h-5 cursor-pointer" />
            </a>
            <a className="flex sm:hidden" onClick={() => setInfoOpen(true)}>
              <Info className="w-5 h-5 cursor-pointer" />
            </a>
          </>
        )}
      </h3>
      {/* Request's heading sits beside the sidebar, so its tooltip opens rightward. */}
      {info && (
        <Tooltip id={id} openOnClick place={n === 1 ? "bottom-start" : "bottom"} {...tooltipLook}>
          {info}
        </Tooltip>
      )}
      {info && infoOpen && <IckbModal isOpen={infoOpen} onClose={() => setInfoOpen(false)} infos={info} />}
    </>
  );
}
