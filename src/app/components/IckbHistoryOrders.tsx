import React from "react";
import { ickb } from "@ickb/sdk";
import { ccc } from "@ckb-ccc/connector-react";
import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import { readMoment, useSend } from "@/cores/ickb";
import { IckbCompletedCard } from "./IckbConversionCards";
import SkeletonLoader from "./SkeletonLoader";
import { useTranslation } from "react-i18next";
import { ButtonLoadingContent } from "./ButtonLoadingContent";
import { IckbStep } from "./IckbStep";
import IckbOrderInfo from "./IckbOrderInfo";

// Five cards, and five more per click, as the Dashboard's Recent Transactions.
const PAGE_SIZE = 5;

/**
 * "3 Completed": done conversions, newest first. The history lists ongoing ones too, under their
 * Collect card's txHash, so they are skipped at render against `state`, Collect's read, as the
 * SDK's docs advise: a filter on the fetched page would show one sent in between as completed.
 */
const IckbHistoryOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const signer = ccc.useSigner();
    const { t } = useTranslation();
    const [limit, setLimit] = React.useState(PAGE_SIZE);
    // Ongoing conversions can take places in the read, so it covers them and a page still fills.
    const ongoing = state.positions.length;
    const { busy } = useSend();
    const { data, isError, isPlaceholderData } = useQuery({
        // Keyed by Collect's read (IckbForm), which also covers `ongoing`. Read once Collect's
        // build lands, it runs ahead of the state by the read and the build: a conversion another
        // device commits in that gap shows as completed until Collect moves on. Polled on its own,
        // it could run a minute ahead.
        queryKey: ["ickbHistory", readMoment(state), limit],
        staleTime: Infinity,
        // None while a send runs (cores/ickb): a Show more click reads once it ends.
        queryFn: signer && !busy
            ? async () => {
                const entries: ickb.HistoryEntry[] = [];
                // One entry past the page and the ongoing ones tells whether to offer more;
                // breaking stops the reads.
                for await (const entry of ickb.readHistory(signer)) {
                    entries.push(entry);
                    if (entries.length > limit + ongoing) break;
                }
                return { entries, limit };
            }
            : skipToken,
        // A longer page keeps the shorter one shown while it loads; never another wallet's, since
        // a new signer remounts the page.
        placeholderData: keepPreviousData,
    });
    // The state's skeleton on the first read, so the empty text shows only for an empty history.
    if (data === undefined && !isError) {
        return <SkeletonLoader showHeader={false} itemCount={3} />;
    }
    const ongoingHashes = new Set(state.positions.map((position) => position.txHash));
    const completed = (data?.entries ?? []).filter((entry) => !ongoingHashes.has(entry.txHash));
    const entries = completed.slice(0, limit);
    // Exact, since the read holds one entry more than the page and the ongoing ones.
    const hasMore = completed.length > limit;
    // Only a longer page shows loading; a same-page refetch keeps its cards as they are.
    const isGrowing = isPlaceholderData && data !== undefined && data.limit < limit;

    return (
        <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
            <IckbStep
                n={3}
                info={IckbOrderInfo({
                    title: t("ickbOrderInfo.title"),
                    desc: t("ickbHistoryOrders.info"),
                })}
                className="mb-4"
            />
            {entries.length > 0 ? <>
                <div className="grid gap-2">
                    {entries.map((entry) => <IckbCompletedCard key={entry.txHash} entry={entry} />)}
                </div>
                {hasMore ? (
                    // Fixed height and self-start keep the card still while the spinner shows.
                    <button
                        className="self-start h-6 mt-4 text-cyan-400 enabled:hover:underline"
                        onClick={() => setLimit(limit + PAGE_SIZE)}
                        disabled={isGrowing}
                        aria-busy={isGrowing}
                    >
                        {isGrowing ? (
                            <ButtonLoadingContent>{t("ickbHistoryOrders.showMore")}</ButtonLoadingContent>
                        ) : (
                            t("ickbHistoryOrders.showMore")
                        )}
                    </button>
                ) : undefined}</>
                : <div className="flex flex-grow items-center justify-center bg-gray-800 rounded-lg p-4">
                    <p className="text-gray-400">{t(isError ? "ickbForm.stateError" : "ickbHistoryOrders.none")}</p>
                </div>}
        </div>
    )
}
export default IckbHistoryOrders;
