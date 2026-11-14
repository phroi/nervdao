import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { directionIcons } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";
import { Amount } from "./Amount";

export function IckbHistoryOrderItems({
    entry: { txHash, timestamp, direction, amount },
}: {
    entry: ickb.HistoryEntry;
}) {
    const { t } = useTranslation();
    const { index } = useGetExplorerLink();
    const Icon = directionIcons[direction];

    return (
        <a
            href={`${index}/transaction/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            // The Dashboard's row: icon, label over date, amount at the right. On a phone the amount
            // moves up beside the label so the date can run under it instead of colliding.
            className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 py-2 rounded-lg px-2 -mx-2 transition-colors hover:bg-white/10"
        >
            {/* The Dashboard's 32px circle on the selected direction tab's fill, its glyph
                spanning nearly 60% of it so it reads at a glance. */}
            <div className="row-span-2 bg-btn-gradient text-gray-800 rounded-full p-[5px]">
                <Icon className="w-[22px] h-[22px]" />
            </div>
            <p className="text-white font-work-sans text-body-2">{t(`ickbDirection.${direction}`)}</p>
            <div className="sm:row-span-2 text-white font-work-sans text-body-2">
                <Amount
                    value={formatBalance(ccc.fixedPointToString(amount))}
                    unit={direction === "ckb-to-ickb" ? "CKB" : "iCKB"}
                />
            </div>
            <p className="col-span-2 sm:col-span-1 text-gray-400 font-work-sans text-sm">{new Date(Number(timestamp)).toLocaleString()}</p>
        </a>
    );
}
