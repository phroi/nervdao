import React, { useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import IckbConvert from "./IckbConvert";
import IckbActiveOrders from "./IckbActiveOrders";
import IckbHistoryOrders from "./IckbHistoryOrders";
import { useTranslation } from "react-i18next";
import { IckbStep } from "./IckbStep";
import IckbOrderInfo from "./IckbOrderInfo";
import { readMoment, useSend } from "@/cores/ickb";
import { useConversionPreview } from "@/hooks/IckbTransaction";

const IckbForm: React.FC<{ state: ickb.State }> = ({ state }) => {
    const { t } = useTranslation();
    // From a send's start until a state read begun after it arrives, the cards are handed the
    // state they last had, which no preview builds on. Mounted mid-send there is none: the newest
    // read stands in, and useConversionPreview builds nothing on it.
    const send = useSend();
    const frozen = send.busy || readMoment(state) < send.at;
    const [kept, setKept] = useState<ickb.State>();
    if (!frozen && kept !== state) {
        setKept(state);
    }
    const shown = (frozen && kept) || state;
    // Collect is a conversion of zero, which collects what is ready (filled orders, ones the
    // bot won't fill, receipts, matured withdrawals); fillable orders keep waiting for the bot.
    // Collect and Completed both draw from the read of the build Collect shows, so they stay
    // still while a send confirms and switch together when Collect's fresh build lands; only a
    // Show more click reads Completed again.
    const collect = useConversionPreview(shown, "ckb-to-ickb", ccc.Zero);
    const collectState = collect.shown?.state ?? shown;
    // What any request does, for the heading's info: the Via row's words with
    // their full phrases, and that a request also collects, as its button says.
    const info = IckbOrderInfo({
        title: t("ickbRequestInfo.title"),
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
            {/* Two columns from lg: phase 1, the Request card with its rate chart, on the left;
                your conversions on the right, Collect over Completed, in progress then done.
                From 2xl the right column dissolves into Ickb's three equal grid columns:
                Request, Collect, Completed. Below lg everything stacks in that same order. */}
            <div className="contents lg:flex lg:flex-col lg:flex-1">
                {/* p-4 on a phone, as the Dashboard's cards: a 320px screen then fits both tabs. */}
                <div className="bg-gray-800 rounded-lg p-4 sm:p-6">
                    {/* Phase 1, beside phase 2's card. From lg the -mt-2 puts this heading level with
                        that one, whose card has the smaller p-4 inset. */}
                    <IckbStep n={1} info={info} className="mb-4 lg:-mt-2" />
                    <IckbConvert state={shown} />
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
