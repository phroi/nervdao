import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { readHistoryPage, identityKey } from "@/cores/ickb";
import { IckbHistoryOrderItems } from "./IckbHistoryOrderItems";
import { useTranslation } from "react-i18next";
import { DashboardRecentTransactionsSkeleton } from "./TransactionSkeleton";

// Five rows, and five more per click, as the Dashboard's Recent Transactions.
const PAGE_SIZE = 5;

const IckbHistoryOrders: React.FC = () => {
    const signer = ccc.useSigner();
    const { t } = useTranslation();
    const [limit, setLimit] = React.useState(PAGE_SIZE);
    const key = identityKey(signer);
    const { data, isError } = useQuery({
        queryKey: ["ickbHistory", key, limit],
        queryFn: signer ? () => readHistoryPage(signer, limit) : skipToken,
        refetchInterval: 60_000,
        // A longer page keeps the shorter one on screen while it loads, but never another wallet's.
        placeholderData: (previous, previousQuery) =>
            previousQuery?.queryKey[1] === key ? previous : undefined,
    });
    // The first read is still loading: NervDAO's own history skeleton, so the empty text below
    // only shows for an account with no conversions.
    if (data === undefined && !isError) {
        return <DashboardRecentTransactionsSkeleton itemCount={PAGE_SIZE} className="" />;
    }
    const entries = data?.entries ?? [];

    return (
        <>
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                <h3 className="text-xl font-play font-bold mb-4">{t("ickbHistoryOrders.recentOrders")}</h3>
                {entries.length > 0 ? <>
                    {entries.map((entry) => <IckbHistoryOrderItems key={entry.txHash} entry={entry} />)}
                    {data?.hasMore ? (
                        <button
                            className="self-start text-cyan-400 mt-4 hover:underline"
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
