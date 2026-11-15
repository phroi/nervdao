import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { readHistoryPage, identityKey } from "@/cores/ickb";
import { IckbHistoryOrderItems } from "./IckbHistoryOrderItems";
import { useTranslation } from "react-i18next";
import { DashboardRecentTransactionsSkeleton } from "./TransactionSkeleton";
import { ButtonLoadingContent } from "./ButtonLoadingContent";

// Five rows, and five more per click, as the Dashboard's Recent Transactions.
const PAGE_SIZE = 5;

const IckbHistoryOrders: React.FC = () => {
    const signer = ccc.useSigner();
    const { t } = useTranslation();
    const [limit, setLimit] = React.useState(PAGE_SIZE);
    const key = identityKey(signer);
    const { data, isError, isPlaceholderData } = useQuery({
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
                        // While the longer page loads (the shorter one still shown as placeholder;
                        // the 60 s refetch of the same page is not a placeholder), the link shows
                        // the "Confirming..." buttons' spinner and takes no second click. Its fixed
                        // height and self-start keep the card's layout still as the spinner appears.
                        <button
                            className="self-start h-6 mt-4 text-cyan-400 enabled:hover:underline"
                            onClick={() => setLimit(limit + PAGE_SIZE)}
                            disabled={isPlaceholderData}
                            aria-busy={isPlaceholderData}
                        >
                            {isPlaceholderData ? (
                                <ButtonLoadingContent>{t("ickbHistoryOrders.viewAllHistory")}</ButtonLoadingContent>
                            ) : (
                                t("ickbHistoryOrders.viewAllHistory")
                            )}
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
