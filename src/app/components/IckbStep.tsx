import React from "react";
import { useTranslation } from "react-i18next";

/**
 * The phase a card stands for, as a small cyan line above its content: 1 Request on the form,
 * 2 Collect above Converting's title. A label rather than a title, so Converting stays the card's
 * name and the Collect button its action. The disc is tinted as the Nervos DAO cards' Deposited
 * badge; screen readers hear "Step n: name".
 */
export function IckbStep({ n, className = "" }: { n: 1 | 2; className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={`flex items-center gap-2 font-play text-sm font-bold text-cyan-400 ${className}`}>
      <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-900 text-xs">
        {n}
      </span>
      <span className="sr-only">{t("ickbStep.step", { n })}:</span>
      {t(n === 1 ? "ickbStep.request" : "ickbStep.collect")}
    </p>
  );
}
