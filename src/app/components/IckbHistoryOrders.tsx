import React from "react";
import { ickb } from "@ickb/sdk";
import { ccc } from "@ckb-ccc/connector-react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { ageText, readHistoryPage, identityKey } from "@/cores/ickb";
import { ConversionTopLine, IckbCompletedCard } from "./IckbConversionCards";
import { useTranslation } from "react-i18next";
import { ButtonLoadingContent } from "./ButtonLoadingContent";
import { IckbStep } from "./IckbStep";
import IckbOrderInfo from "./IckbOrderInfo";

// Five cards, and five more per click, as the Dashboard's Recent Transactions.
const PAGE_SIZE = 5;

/**
 * "3 Completed": the account's conversions that are done, newest first. The history lists the
 * ongoing ones too, under the same txHash as their Collect card, so they are skipped at render
 * against `state`, the same object Collect draws from (sdk/docs/history.md): a filter applied
 * to the fetched page would show a conversion sent in between as completed until both reads
 * refresh.
 */
const IckbHistoryOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const signer = ccc.useSigner();
    const { t, i18n } = useTranslation();
    const [limit, setLimit] = React.useState(PAGE_SIZE);
    const key = identityKey(signer);
    // Each ongoing conversion can take a place in the read, so it covers them and a page still fills.
    const ongoing = state.positions.length;
    const { data, isError, isPlaceholderData } = useQuery({
        // Read right after its state: keyed by that state read (which also covers `ongoing`),
        // the history refreshes when the state does, its 60 s poll or after a send. It runs
        // ahead of the state only by the gap between the two reads: a conversion committed in
        // that gap, from another device, shows as completed until the next state read. Polled
        // on its own, it could run a minute ahead.
        queryKey: ["ickbHistory", key, identityKey(state), limit],
        queryFn: signer
            ? async () => ({ ...(await readHistoryPage(signer, limit + ongoing)), limit })
            : skipToken,
        // A longer page keeps the shorter one on screen while it loads, but never another wallet's.
        placeholderData: (previous, previousQuery) =>
            previousQuery?.queryKey[1] === key ? previous : undefined,
    });
    // The first read is still loading: a skeleton of the loaded card, its head and five items,
    // so the empty text below only shows for an account with no completed conversion. Each item
    // is the card's own lines with sample text hidden, so it wraps where a card does, in each
    // language and width, and keeps the loaded height. Each bar is a 1em ::after centred on its
    // text, 14px and 16px as the Dashboard's skeleton bars, about 8px apart: the text's own box,
    // its full line, stacked the bars into one block. Inert, so that text is neither read out as
    // five conversions nor matched by find-in-page.
    if (data === undefined && !isError) {
        return (
            <div inert className="bg-gray-900 rounded-lg p-4 animate-pulse">
                <div className="h-7 w-40 mb-4 bg-gray-700 rounded" />
                <div className="grid gap-2">
                    {Array.from({ length: PAGE_SIZE }, (_, i) => (
                        <div
                            key={i}
                            className="bg-gray-800/50 rounded-lg px-3 py-2 [&_span]:relative [&_span]:text-transparent [&_span]:after:absolute [&_span]:after:inset-x-0 [&_span]:after:top-1/2 [&_span]:after:h-[1em] [&_span]:after:-translate-y-1/2 [&_span]:after:rounded [&_span]:after:bg-gray-700"
                        >
                            <ConversionTopLine
                                direction="ckb-to-ickb"
                                status={t("ickbHistoryOrders.requestedAgo", { age: ageText(11.5 * 3_600_000, i18n.language) })}
                            />
                            <div className="mt-0.5 font-play font-bold">
                                <span>1500.00 CKB</span>
                            </div>
                        </div>
                    ))}
                </div>
                {/* Show more's line: its h-6 and mt-4, the bar centred in it. */}
                <div className="mt-4 h-6 flex items-center">
                    <div className="h-4 w-24 bg-gray-700 rounded" />
                </div>
            </div>
        );
    }
    const ongoingHashes = new Set(state.positions.map((position) => position.txHash));
    const completed = (data?.entries ?? []).filter((entry) => !ongoingHashes.has(entry.txHash));
    const entries = completed.slice(0, limit);
    // More may exist past the read, or past the page among the survivors.
    const hasMore = data?.hasMore || completed.length > limit;
    // Loading only while a longer page replaces a shorter one: a refetch of the same page, or a
    // change in the count of ongoing conversions, keeps its cards as they are.
    const isGrowing = isPlaceholderData && data !== undefined && data.limit < limit;

    return (
        <>
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                {/* Its info says what the name leaves open: done means fully collected, the line
                    between this list and Collect's, and a card opens its transaction. */}
                <IckbStep
                    n={3}
                    info={IckbOrderInfo({
                        whatAreActiveOrders: t("ickbOrderInfo.whatAreActiveOrders"),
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
                        // While the longer page loads (the shorter one still shown as placeholder;
                        // the 60 s refetch of the same page is not a placeholder), the link shows
                        // the "Confirming..." buttons' spinner and takes no second click. Its fixed
                        // height and self-start keep the card's layout still as the spinner appears.
                        <button
                            className="self-start h-6 mt-4 text-cyan-400 enabled:hover:underline"
                            onClick={() => setLimit(limit + PAGE_SIZE)}
                            disabled={isGrowing}
                            aria-busy={isGrowing}
                        >
                            {isGrowing ? (
                                <ButtonLoadingContent>{t("ickbHistoryOrders.viewAllHistory")}</ButtonLoadingContent>
                            ) : (
                                t("ickbHistoryOrders.viewAllHistory")
                            )}
                        </button>
                    ) : undefined}</>
                    : <div className={`flex flex-grow items-center justify-center bg-gray-800 rounded-lg p-4`}>
                        <p className="text-gray-400">{t(isError ? "ickbForm.stateError" : "ickbHistoryOrders.none")}</p>
                    </div>}
            </div>
        </>
    )
}
export default IckbHistoryOrders;
