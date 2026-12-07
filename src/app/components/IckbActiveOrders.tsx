import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { IckbOngoingCard } from "./IckbConversionCards";
import { failureLabel, useConversionPreview, useConvert } from "@/hooks/IckbTransaction";
import { Amount } from "./Amount";
import IckbOrderInfo from "./IckbOrderInfo";
import { useTranslation } from "react-i18next";
import { IckbStep } from "./IckbStep";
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
    });

    return (
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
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
                {/* What the collection returns beyond the cards and costs, as NervDAO shows every
                    fee before signing; always there, so the card never jumps. sm:px-2 matches the
                    Request card's p-6 columns. A collection pays no conversion fee, only this one. */}
                <div className="mt-4 space-y-2 sm:px-2">
                    <div className="flex justify-between">
                        <span>{t("ickbTxInfo.cellSpaceBack")}</span>
                        <Amount
                            value={built?.ok ? ccc.fixedPointToString(state.cellSpaceCollectable) : noFigure}
                            unit={built?.ok ? "CKB" : ""}
                        />
                    </div>
                    <div className="flex justify-between">
                        <span>{t("ickbTxInfo.networkFee")}</span>
                        <Amount
                            value={built?.ok ? ccc.fixedPointToString(built.networkFee) : noFigure}
                            unit={built?.ok ? "CKB" : ""}
                        />
                    </div>
                </div>
                <button
                    className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
                    onClick={collect}
                    disabled={locked || !built?.ok}
                >
                    {buttonText}
                </button>
            </div>
    )
}
export default IckbActiveOrders;
