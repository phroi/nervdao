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
 * "3 Completed": the account's conversions that are done, newest first. The history lists the
 * ongoing ones too, under the same txHash as their Collect card, so they are skipped at render
 * against `state`, the read Collect draws from (IckbForm), as the SDK's history docs advise: a
 * filter applied to the fetched page would show a conversion sent in between as completed until
 * both reads refresh.
 */
const IckbHistoryOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const signer = ccc.useSigner();
    const { t } = useTranslation();
    const [limit, setLimit] = React.useState(PAGE_SIZE);
    // Each ongoing conversion can take a place in the read, so it covers them and a page still fills.
    const ongoing = state.positions.length;
    const { busy } = useSend();
    const { data, isError, isPlaceholderData } = useQuery({
        // Keyed by the read Collect draws from (which also covers `ongoing`), the history refreshes
        // only when Collect moves to a newer read, once its build on it lands, after the 60 s poll
        // or a send; so it stays still while a send confirms. Read once that build lands, it runs
        // ahead of the state by the read and the build: a conversion committed in that gap, from
        // another device, shows as completed until Collect moves on. Polled on its own, it could
        // run a minute ahead.
        queryKey: ["ickbHistory", readMoment(state), limit],
        staleTime: Infinity,
        // None while a send runs (startSend), a Show more click's included: it reads at the end.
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
        // A longer page keeps the shorter one on screen while it loads. Never another wallet's: the
        // iCKB page is keyed by signer, and a remount starts with no previous page.
        placeholderData: keepPreviousData,
    });
    // The first read is still loading: the same skeleton the card shows while the state loads,
    // so the empty text below only shows for an account with no completed conversion.
    if (data === undefined && !isError) {
        return <SkeletonLoader showHeader={false} itemCount={3} />;
    }
    const ongoingHashes = new Set(state.positions.map((position) => position.txHash));
    const completed = (data?.entries ?? []).filter((entry) => !ongoingHashes.has(entry.txHash));
    const entries = completed.slice(0, limit);
    // The read holds one more entry than the page and the ongoing ones, so it leaves more than a
    // page of completed ones exactly when more exist.
    const hasMore = completed.length > limit;
    // Loading only while a longer page replaces a shorter one: a refetch of the same page, or a
    // change in the count of ongoing conversions, keeps its cards as they are.
    const isGrowing = isPlaceholderData && data !== undefined && data.limit < limit;

    return (
        <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
            {/* Its info says what the name leaves open: done means fully collected, the line
                between this list and Collect's, and a card opens its transaction. */}
            <IckbStep
                n={3}
                info={IckbOrderInfo({
                    title: t("ickbOrderInfo.title"),
                    desc: t("ickbHistoryOrders.info"),
                })}
                className="mb-4"
            />
            {entries.length > 0 ? <>
                {/* Spaced as Collect's cards, whose quieter form these are. */}
                <div className="grid gap-2">
                    {entries.map((entry) => <IckbCompletedCard key={entry.txHash} entry={entry} />)}
                </div>
                {hasMore ? (
                    // While a longer page loads, the link shows the buttons' spinner and takes no
                    // second click. Its fixed height and self-start keep the card still meanwhile.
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
