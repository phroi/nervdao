import React from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import IckbConvert from "./IckbConvert";
import IckbActiveOrders from "./IckbActiveOrders";
import IckbHistoryOrders from "./IckbHistoryOrders";
import { useTranslation } from "react-i18next";
import { IckbStep } from "./IckbStep";
import IckbOrderInfo from "./IckbOrderInfo";
import { useConversionPreview } from "@/hooks/IckbTransaction";

const IckbForm: React.FC<{ state: ickb.State }> = ({ state }) => {
    const { t } = useTranslation();
    // Collect is a conversion of zero, which collects what is ready; fillable orders keep waiting
    // for the bot. Completed draws from the read of Collect's shown build, so both move together.
    const collect = useConversionPreview(state, "ckb-to-ickb", ccc.Zero);
    const collectState = collect.shown?.state ?? state;
    // The heading's info: the Via row's words with their full phrases.
    const title = t("ickbRequestInfo.title");
    const info = IckbOrderInfo({
        title,
        desc: t("ickbRequestInfo.desc"),
        states: (["order", "direct-plus-order"] as const).map((way) => ({
            state: "way" as const,
            label: t("ickbOrderInfo.stateLabel", { state: t(`ickbTxInfo.via-${way}`) }),
            desc: t(`ickbTxInfo.${way}`),
        })),
        tip: t("ickbOrderInfo.tip"),
        tipDesc: t("ickbRequestInfo.tipDesc"),
    });
    return (
        <>
            {/* From lg, Request on the left and Collect over Completed on the right; from 2xl the
                right column dissolves into Ickb's three equal columns; below lg all stack. */}
            <div className="contents lg:flex lg:flex-col lg:flex-1">
                {/* p-4 on a phone, as the Dashboard's cards: a 320px screen then fits both tabs. */}
                <div className="bg-gray-800 rounded-lg p-4 sm:p-6">
                    {/* From lg, -mt-2 levels this heading with Collect's, whose card has p-4. */}
                    <IckbStep n={1} info={{ label: title, content: info }} className="mb-4 lg:-mt-2" />
                    <IckbConvert state={state} />
                </div>
            </div>
            <div className="contents lg:flex lg:flex-col lg:flex-1 lg:space-y-6 2xl:contents">
                <IckbActiveOrders state={collectState} preview={collect} />
                <IckbHistoryOrders state={collectState} />
            </div>
        </>
    );
};

export default IckbForm;
