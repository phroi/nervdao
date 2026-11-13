import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { readHistoryPage, identityKey } from "@/cores/ickb";
import { IckbHistoryOrderItems, type RecentOrder } from "./IckbHistoryOrderItems";
import { useTranslation } from "react-i18next";

// Rows, not entries: enough to fill the card beside the form with a conversion preview open,
// at desktop height. Idle, the form is shorter and this column already the taller one.
const PAGE_SIZE = 7;

const IckbHistoryOrders: React.FC<{ className?: string }> = ({ className = "" }) => {
    const signer = ccc.useSigner();
    const { t } = useTranslation();
    const [limit, setLimit] = React.useState(PAGE_SIZE);
    const key = identityKey(signer);
    const { data, isError } = useQuery({
        queryKey: ["ickbHistory", key, limit],
        queryFn: signer ? () => readHistoryPage(signer, limit) : skipToken,
        refetchInterval: 30000,
        // A longer page keeps the shorter one on screen while it loads, but never another wallet's.
        placeholderData: (previous, previousQuery) =>
            previousQuery?.queryKey[1] === key ? previous : undefined,
    });
    const txs: RecentOrder[] = (data?.entries ?? []).flatMap(({ txHash, timestamp, operations }) =>
        operations.map((operation): RecentOrder => {
            switch (operation.kind) {
                case "deposit":
                    return { txHash, timestamp, operation: "dao_deposit", amount: operation.ckb, unit: "CKB" };
                case "withdrawal":
                    return { txHash, timestamp, operation: "dao_withdraw", amount: operation.ckb, unit: "CKB" };
                case "order":
                    // A user order offers one side: iCKB to sell, or CKB to buy with.
                    return operation.ickb > BigInt(0)
                        ? { txHash, timestamp, operation: "order_withdraw", amount: operation.ickb, unit: "iCKB" }
                        : { txHash, timestamp, operation: "order_deposit", amount: operation.ckb, unit: "CKB" };
            }
        }),
    );

    return (
        <>
            <div className={`bg-gray-900 rounded-lg p-4 flex flex-col ${className}`}>
                <h3 className="text-xl font-play font-bold mb-4">{t("ickbHistoryOrders.recentOrders")}</h3>
                {txs.length > 0 ? <>
                    {txs.map((item, index) => {
                        return (
                            <IckbHistoryOrderItems
                                key={`${item.txHash}-${index}`}
                                item={item}
                            />
                        )
                    })}
                    {data?.hasMore ? (
                        <button
                            className="text-cyan-400 mt-4 hover:underline"
                            onClick={() => setLimit(limit + PAGE_SIZE)}
                        >
                            {t("ickbHistoryOrders.viewAllHistory")}
                        </button>
                    ) : undefined}</>
                    : <div className={`flex flex-grow items-center justify-center bg-gray-800 rounded-lg p-4`}>
                        <p className="text-gray-400">{t(isError ? "ickbForm.stateError" : "ickbHistoryOrders.noRecentTransactions")}</p>
                    </div>}
            </div>
        </>
    )
}
export default IckbHistoryOrders;
