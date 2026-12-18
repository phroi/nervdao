import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { IckbOngoingCard } from "./IckbConversionCards";
import { failureLabel, useConversionPreview, useConvert } from "@/hooks/IckbTransaction";
import { Amount } from "./Amount";
import IckbOrderInfo from "./IckbOrderInfo";
import { useTranslation } from "react-i18next";
import { exactText, figureText } from "@/cores/ickbFigures";
import { IckbStep } from "./IckbStep";
import { IckbUnit } from "./IckbUnit";
import { ButtonLoadingContent } from "./ButtonLoadingContent";

/** "2 Collect": `preview` is the collection's build (IckbForm) and `state` its read. */
const IckbActiveOrders: React.FC<{
    state: ickb.State;
    preview: ReturnType<typeof useConversionPreview>;
}> = ({ state, preview: { shown, locked, lockedLabel } }) => {
    const { t } = useTranslation();
    const convert = useConvert();
    const built = shown?.built;
    const collect = () => built?.ok && convert(built);
    // A row without its figure: "..." only while the build is on its way, "-" with none coming.
    const noFigure = shown ? "-" : "...";
    const buttonText = locked ? (
        // As Request's reads, so a phone shows the wait where the action started.
        <ButtonLoadingContent>{t(lockedLabel)}</ButtonLoadingContent>
    ) : (
        failureLabel(t, shown, "ckb-to-ickb") ?? t("ickbActiveOrders.collect")
    );
    // The heading's info: each badge state under the badge's own label, so the two agree.
    const info = IckbOrderInfo({
        title: t("ickbOrderInfo.title"),
        desc: t("ickbOrderInfo.desc"),
        states: (["none", "some", "all"] as const).map((state) => ({
            state,
            label: t("ickbOrderInfo.stateLabel", { state: t(`ickbOrderItem.${state}`) }),
            desc: t(`ickbOrderInfo.${state}`),
        })),
        // The headline's CKB row is never zero while anything is collectable, since every
        // collected cell returns its cell space; after a CKB to iCKB request that is the CKB.
        tip: t("ickbOrderInfo.tip"),
        tipDesc: t("ickbOrderInfo.tipDesc"),
    });

    return (
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                <IckbStep n={2} info={info} dot={state.hasCollectable} className="mb-4" />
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
                {/* What Collect brings into the wallet, as Request's "You'll receive": centred under
                    its label, between the conversions it comes from and the button. One row per
                    asset, CKB first, so two figures never read as one, and both always there, so
                    the button never moves. A row at zero is dimmed: iCKB whenever only CKB comes
                    back, and CKB only with nothing to collect, since every collectable cell returns
                    its cell space, which the CKB includes. */}
                <p className="pt-4 pb-3 text-center">
                    <span className="block text-gray-400">{t("ickbOrderItem.all")}</span>
                    {/* A centred two-column grid, figures right-aligned and units left-aligned, so the
                        decimal points, the icons and the names each line up across the two rows. It
                        cannot wrap, so under 390px, where two seven-digit amounts overflowed the card,
                        it steps down a size, as Request's headline does to match. */}
                    <span className="inline-grid grid-cols-[auto_auto] items-baseline gap-x-3 text-3xl max-[389px]:text-2xl font-bold font-play tabular-nums">
                        {([["CKB", state.ckbCollectable], ["iCKB", state.ickbCollectable]] as const).map(([unit, amount]) => {
                            const dim = amount === ccc.Zero ? "text-gray-500" : "";
                            return (
                                <React.Fragment key={unit}>
                                    <span className={`text-right ${dim}`}>{figureText(amount)}</span>
                                    <IckbUnit unit={unit} className={`justify-self-start ${dim}`} />
                                </React.Fragment>
                            );
                        })}
                    </span>
                </p>
                <button
                    className="flex h-12 w-full items-center justify-center rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
                    onClick={collect}
                    disabled={locked || !built?.ok}
                >
                    {buttonText}
                </button>
                {/* Under the button, as Request's: a collection pays no conversion fee, only this one.
                    Always there, so the card never jumps; sm:px-2 matches the Request card's p-6
                    columns. */}
                <div className="mt-4 space-y-2 sm:px-2">
                    <div className="flex justify-between">
                        <span>{t("ickbTxInfo.networkFee")}</span>
                        <Amount
                            value={built?.ok ? exactText(built.networkFee) : noFigure}
                            unit={built?.ok ? "CKB" : ""}
                        />
                    </div>
                </div>
            </div>
    )
}
export default IckbActiveOrders;
