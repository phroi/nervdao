import React from "react";
import { icons } from "lucide-react";
import { ccc } from "@ckb-ccc/connector-react";
import { useTranslation } from "react-i18next";
import { useGetExplorerLink } from "@/hooks/Explorer";
import { formatBalance } from "@/utils/stringUtils";
import { Amount } from "./Amount";

export type RecentOrder = {
    timestamp: bigint;
    operation: "order_deposit" | "order_withdraw" | "dao_deposit" | "dao_withdraw";
    amount: bigint;
    unit: "CKB" | "iCKB";
    txHash: string;
}

interface IckbRecepitsItemProps {
    item: RecentOrder
}

export function IckbHistoryOrderItems({
    item
}: IckbRecepitsItemProps) {
    const { t } = useTranslation();
    const { index } = useGetExplorerLink();

    // The selected direction tab's fill, each direction drawn as what it yields: iCKB as the
    // sidebar's droplet, CKB as coins. The Nervos DAO steps keep the Dashboard's glyphs.
    const iconColor = {
        order_deposit: "bg-btn-gradient text-gray-800",
        order_withdraw: "bg-btn-gradient text-gray-800",
        dao_deposit: "bg-cyan-600",
        dao_withdraw: "bg-purple-600",
    }[item.operation];
    const actionText = {
        order_deposit: t("ickbHistoryOrderItems.swapCkbToIckb"),
        order_withdraw: t("ickbHistoryOrderItems.withdrawCkbFromIckb"),
        dao_deposit: t("ickbHistoryOrderItems.nervosDAODeposit"),
        dao_withdraw: t("ickbHistoryOrderItems.nervosDAOWithdraw"),
    }[item.operation];
    const Icon = {
        order_deposit: icons["Droplet"],
        order_withdraw: icons["Coins"],
        dao_deposit: icons["Download"],
        dao_withdraw: icons["ClockArrowUp"],
    }[item.operation];

    return (
        <a
            href={`${index}/transaction/${item.txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between py-2 rounded-lg px-2 -mx-2 transition-colors hover:bg-white/10"
        >
            <div className="flex items-center">
                {/* The Dashboard's 32px circle, its glyph spanning nearly 60% of it so it reads at a glance. */}
                <div className={`${iconColor} rounded-full p-[5px] mr-3`}>
                    <Icon className="w-[22px] h-[22px]" />
                </div>
                <div>
                    <p className="text-white font-work-sans text-body-2">{actionText}</p>
                    <p className="text-gray-400 font-work-sans text-sm">{new Date(Number(item.timestamp)).toLocaleString()}</p>
                </div>
            </div>
            <div className="text-white font-work-sans text-body-2">
                <Amount value={formatBalance(ccc.fixedPointToString(item.amount))} unit={item.unit} />
            </div>
        </a>
    );
}
