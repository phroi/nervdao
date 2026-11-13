import React from "react";
import { Droplet, Hexagon } from "lucide-react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { formatBalance } from "@/utils/stringUtils";
import { Amount } from "./Amount";

// Each direction drawn as what it yields: iCKB as the sidebar's droplet, CKB as an outlined
// hexagon, the same stroke and size.
const directionIcons = { "ckb-to-ickb": Droplet, "ickb-to-ckb": Hexagon };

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
            className="flex items-center justify-between py-2 rounded-lg px-2 -mx-2 transition-colors hover:bg-white/10"
        >
            <div className="flex items-center">
                {/* The Dashboard's 32px circle on the selected direction tab's fill, its glyph
                    spanning nearly 60% of it so it reads at a glance. */}
                <div className="bg-btn-gradient text-gray-800 rounded-full p-[5px] mr-3">
                    <Icon className="w-[22px] h-[22px]" />
                </div>
                <div>
                    <p className="text-white font-work-sans text-body-2">{t(`ickbDirection.${direction}`)}</p>
                    <p className="text-gray-400 font-work-sans text-sm">{new Date(Number(timestamp)).toLocaleString()}</p>
                </div>
            </div>
            <div className="text-white font-work-sans text-body-2">
                <Amount
                    value={formatBalance(ccc.fixedPointToString(amount))}
                    unit={direction === "ckb-to-ickb" ? "CKB" : "iCKB"}
                />
            </div>
        </a>
    );
}
