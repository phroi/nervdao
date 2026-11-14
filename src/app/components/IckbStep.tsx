import React from "react";
import { useTranslation } from "react-i18next";

/**
 * The phase a card stands for: 1 requests a conversion, 2 waits for it and collects it. A
 * tinted cyan disc as the Nervos DAO cards' Deposited badge; screen readers hear "Step n".
 */
export function IckbStep({ n }: { n: 1 | 2 }) {
  const { t } = useTranslation();
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-900 font-play text-sm font-bold text-cyan-400">
      <span aria-hidden>{n}</span>
      <span className="sr-only">{t("ickbStep", { n })}</span>
    </span>
  );
}
