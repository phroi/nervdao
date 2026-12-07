import React from "react";
import { useTranslation } from "react-i18next";
import { InfoIcon } from "./InfoIcon";

/**
 * A phase card's heading: 1 Request on the form, 2 Collect on the ongoing conversions,
 * 3 Completed on the done ones. The phase number sits in a tinted cyan disc as the Nervos DAO
 * cards' Deposited badge; screen readers hear "Step n: name". Its info icon opens `info`.
 */
export function IckbStep({
  n,
  info,
  className,
}: {
  n: 1 | 2 | 3;
  info: React.JSX.Element;
  className: string;
}) {
  const { t } = useTranslation();
  return (
    <h3 className={`flex items-center gap-2 font-play text-xl font-bold ${className}`}>
      <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-900 text-sm text-cyan-400">
        {n}
      </span>
      <span className="sr-only">{t("ickbStep.step", { n })}:</span>
      {t(`ickbStep.${(["request", "collect", "completed"] as const)[n - 1]}`)}
      {/* Request's heading sits beside the sidebar, so its tooltip opens rightward. */}
      <InfoIcon info={info} place={n === 1 ? "bottom-start" : "bottom"} />
    </h3>
  );
}
