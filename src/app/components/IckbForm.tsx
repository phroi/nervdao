import React, { useMemo, useState } from "react";
import { ickb } from "@ickb/sdk";
import IckbConvert from "./IckbConvert";
import IckbActiveOrders from "./IckbActiveOrders";
import IckbHistoryOrders from "./IckbHistoryOrders";
import { useTranslation } from "react-i18next";
import { conversionWayIcons, directionIcons } from "@/cores/ickb";
import { IckbStep } from "./IckbStep";
import { IckbRateChart } from "./IckbRateChart";
import { Info } from "lucide-react";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import IckbOrderInfo from "./IckbOrderInfo";
import { IckbModal } from "./IckbModal";

const directions = ["ckb-to-ickb", "ickb-to-ckb"] as const;

const IckbForm: React.FC<{ state: ickb.State }> = ({ state }) => {
    const [selected, setSelected] = useState<ickb.ConversionDirection>("ckb-to-ickb");
    const { t } = useTranslation();
    const [infoOpen, setInfoOpen] = useState(false);
    // Each tab's typed amount, so the rate chart shows the selected tab's.
    const [amounts, setAmounts] = useState<Record<ickb.ConversionDirection, bigint>>({
        "ckb-to-ickb": BigInt(0),
        "ickb-to-ckb": BigInt(0),
    });
    const onAmount = useMemo(
        () =>
            Object.fromEntries(
                directions.map((d) => [d, (a: bigint) => setAmounts((prev) => (prev[d] === a ? prev : { ...prev, [d]: a }))]),
            ) as Record<ickb.ConversionDirection, (amount: bigint) => void>,
        [],
    );
    // What any request does, for the tooltip and the phone's modal: a legend of the Via row's
    // icons and words with their full phrases, and that a request also collects, as its button
    // says.
    const info = IckbOrderInfo({
        whatAreActiveOrders: t("ickbRequestInfo.title"),
        desc: t("ickbRequestInfo.desc"),
        states: (["order", "direct-plus-order"] as const).map((way) => ({
            state: "way" as const,
            // The icons in their own inline-flex, the words outside it: a flex box would drop the
            // label's trailing space before the description.
            label: (
                <>
                    <span className="mr-1.5 inline-flex items-center align-[-2px]">
                        {conversionWayIcons[way].map((Icon, i) => <Icon key={i} size={16} />)}
                    </span>
                    {t("ickbOrderInfo.stateLabel", { state: t(`ickbTxInfo.via-${way}`) })}
                </>
            ),
            desc: t(`ickbTxInfo.${way}`),
        })),
        tip: t("ickbOrderInfo.tip"),
        tipDesc: t("ickbRequestInfo.tipDesc"),
    });
    return (
        <>
            {/* Two columns from lg: the form with History under it, Collect beside them. From 2xl,
                where two columns would stretch the preview rows apart, the first column dissolves
                into three equal grid columns (Ickb's container): Request, Collect, History, left to
                right, each at its own height. Below
                lg it dissolves into one stack, ordered so Collect comes right under the form and
                the long History last. */}
            <div className="contents lg:flex lg:flex-col lg:flex-1 lg:space-y-6 2xl:contents">
                {/* p-4 on a phone, as the Dashboard's cards: a 320px screen then fits both tabs. */}
                <div className="bg-gray-800 rounded-lg p-4 sm:p-6">
                    {/* Phase 1, beside phase 2's card. From lg the -mt-2 puts this heading level with
                        that one, whose card has the smaller p-4 inset. */}
                    <IckbStep n={1} className="mb-4 lg:-mt-2">
                        <a className="hidden sm:flex" data-tooltip-id="request-tooltip">
                            <Info className="w-5 h-5 cursor-pointer" />
                        </a>
                        <a className="flex sm:hidden" onClick={() => setInfoOpen(true)}>
                            <Info className="w-5 h-5 cursor-pointer" />
                        </a>
                    </IckbStep>
                    {/* A segmented control: the selected tab is a raised primary button (NervDAO's
                        btn-gradient, with the cyan glow its header buttons show on hover) on a
                        darker inset track; the other tab answers hover as those header buttons do. */}
                    <div role="tablist" className="flex gap-1 p-1 mb-6 font-play bg-gray-900 border border-white/10 rounded-lg">
                        {directions.map((direction) => {
                            const Icon = directionIcons[direction];
                            const isSelected = selected === direction;
                            return (
                                <button
                                    key={direction}
                                    type="button"
                                    role="tab"
                                    aria-selected={isSelected}
                                    className={`basis-1/2 h-12 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base rounded-md transition duration-200 ${isSelected
                                        ? "bg-btn-gradient text-gray-800 font-bold shadow-[0_0_8px_0_rgba(71,255,246,0.4)]"
                                        : "text-gray-400 hover:text-white hover:bg-white/10"}`}
                                    onClick={() => setSelected(direction)}
                                >
                                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                    {t(`ickbDirection.${direction}`)}
                                </button>
                            );
                        })}
                    </div>
                    {directions.map((direction) => (
                        <div key={direction} className={selected === direction ? "block" : "hidden"}>
                            <IckbConvert state={state} direction={direction} onAmount={onAmount[direction]} />
                        </div>
                    ))}
                </div>
                <div className="order-1 lg:order-none 2xl:order-last">
                    <IckbHistoryOrders />
                </div>
            </div>
            <div className="contents lg:flex lg:flex-col lg:flex-1 lg:space-y-6">
                <IckbActiveOrders state={state} />
                {/* Why iCKB is worth holding, the APY row's figure shown as a trend. It follows the
                    selected tab. Under Collect it fills that short column without lengthening the
                    form or pushing an action down. On a phone it comes last: it shares History's
                    order-1 and follows it in the DOM. */}
                <div className="bg-gray-900 rounded-lg p-4 order-1 lg:order-none">
                    <IckbRateChart direction={selected} amount={amounts[selected]} />
                </div>
            </div>
            <Tooltip id="request-tooltip" openOnClick place="bottom-start" {...tooltipLook}>
                {info}
            </Tooltip>
            {infoOpen && <IckbModal isOpen={infoOpen} onClose={() => setInfoOpen(false)} infos={info} />}
        </>
    );
};

export default IckbForm;
