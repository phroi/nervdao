import React from "react";
import { useTranslation } from "react-i18next";

/**
 * A phase card's heading: 1 Request on the form, 2 Collect on the conversions. Sized as the
 * History heading, with the phase number in a tinted cyan disc as the Nervos DAO cards'
 * Deposited badge; screen readers hear "Step n: name". Children follow the name (an info icon).
 */
export function IckbStep({
  n,
  className = "",
  children,
}: {
  n: 1 | 2;
  className?: string;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <h3 className={`flex items-center gap-2 font-play text-xl font-bold ${className}`}>
      <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-900 text-sm text-cyan-400">
        {n}
      </span>
      <span className="sr-only">{t("ickbStep.step", { n })}:</span>
      {t(n === 1 ? "ickbStep.request" : "ickbStep.collect")}
      {children}
    </h3>
  );
}
