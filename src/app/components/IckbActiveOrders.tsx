import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { IckbOngoingCard } from "./IckbConversionCards";
import { failureLabel, useConversionPreview, useIckbTransaction } from "@/context/IckbTransactionProvider";
import { Amount } from "./Amount";
import IckbOrderInfo from "./IckbOrderInfo";
import { useTranslation } from "react-i18next";
import { IckbStep } from "./IckbStep";
import { ButtonLoadingContent } from "./ButtonLoadingContent";

const IckbActiveOrders: React.FC<{ state: ickb.State }> = ({ state: live }) => {
    const { t } = useTranslation();
    const { convert } = useIckbTransaction();
    // Collect is a conversion of zero, which collects what is ready (filled orders, ones the
    // bot won't fill, receipts, matured withdrawals); fillable orders keep waiting for the bot.
    // Built ahead like Request's, and the card drawn from the state of that build, so the
    // button signs what the card shows.
    const { shown, isError, frozen, frozenLabel } = useConversionPreview(live, "ckb-to-ickb", ccc.Zero);
    const state = shown?.state ?? live;
    const built = shown?.built;
    const collect = () => built?.ok && convert(built);
    // A row without its figure: "..." only while the build is on its way, "-" with none coming.
    const noFigure = !state.hasCollectable || built?.ok === false || isError ? "-" : "...";
    const buttonText = frozen ? (
        // Busy as the Request button reads, so an action started here says so here too,
        // where a phone's screen is.
        <ButtonLoadingContent>{t(frozenLabel)}</ButtonLoadingContent>
    ) : !state.hasCollectable ? (
        t("ickbActiveOrders.nothingToCollect")
    ) : built?.ok === false ? (
        failureLabel(t, built, "ckb-to-ickb")
    ) : isError ? (
        t("ickbTxInfo.previewUnavailable")
    ) : !built ? (
        <ButtonLoadingContent>{t("ickbTxInfo.previewLoading")}</ButtonLoadingContent>
    ) : (
        t("ickbActiveOrders.extract")
    );
    // What the cards list, for the heading's info: each badge state under its
    // badge's own label, so the two never read differently.
    const info = IckbOrderInfo({
        whatAreActiveOrders: t("ickbOrderInfo.whatAreActiveOrders"),
        desc: t("ickbOrderInfo.desc"),
        states: (["none", "some", "all"] as const).map((state) => ({
            state,
            label: t("ickbOrderInfo.stateLabel", { state: t(`ickbOrderItem.${state}`) }),
            desc: t(`ickbOrderInfo.${state}`),
        })),
    });

    return (
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                {/* Phase 2 heads the card; its info tells what the cards below are. */}
                <IckbStep n={2} info={info} className="mb-4" />
                {state.positions.length > 0 ?
                    <div className="grid gap-2">
                        {state.positions.map((position) => (
                            <IckbOngoingCard key={`${position.txHash}/${position.direction}`} position={position} />
                        ))}
                    </div>
                    : <div className="flex items-center justify-center bg-gray-800 rounded-lg p-4">
                        <p className="text-gray-400">{t("ickbActiveOrders.noActiveOrders")}</p>
                    </div>
                }
                {/* The phase ends with its action, as the form ends with Request conversion. Always
                    there, disabled and saying why while nothing is collectable, as Request's "Enter
                    an amount": appearing only when something was, it made the card jump. Also with
                    no conversions at all, so the first one does not move it either. */}
                {/* What the signed collection returns beyond the cards' amounts and what it costs,
                    as NervDAO shows every transaction's fee before signing. Styled as Request's
                    preview rows (white labels, space-y-2), the kind they are, not as its gray
                    In wallet / Collectable balance rows. Always there, so the card does not jump
                    when something becomes collectable. */}
                {/* From sm the Request card's p-6 insets its rows 8px more than this p-4 card; sm:px-2
                    puts these rows in the same label, number and unit columns, which line up where
                    the two cards stack. The fee is the network fee alone, as a collection pays no
                    conversion fee: named so, rather than as Request's "Fee", which adds the
                    conversion fee and splits the two in its tooltip. */}
                <div className="mt-4 space-y-2 sm:px-2">
                    <div className="flex justify-between">
                        <span>{t("ickbTxInfo.cellSpaceBack")}</span>
                        <Amount
                            value={shown ? ccc.fixedPointToString(shown.state.cellSpaceCollectable) : noFigure}
                            unit={shown ? "CKB" : ""}
                        />
                    </div>
                    <div className="flex justify-between">
                        <span>{t("ickbTxInfo.networkFee")}</span>
                        <Amount
                            value={built?.ok ? ccc.fixedPointToString(built.plannedFee) : noFigure}
                            unit={built?.ok ? "CKB" : ""}
                        />
                    </div>
                </div>
                <button
                    className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
                    onClick={collect}
                    disabled={frozen || !built?.ok}
                >
                    {buttonText}
                </button>
            </div>
    )
}
export default IckbActiveOrders;
