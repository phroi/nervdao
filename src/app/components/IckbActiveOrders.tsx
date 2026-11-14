import React, { useState } from "react";
import { ickb } from "@ickb/sdk";
import { IckbConvertingItem } from "./IckbConvertingItem";
import { useIckbTransaction } from "@/context/IckbTransactionProvider";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import { Info } from "lucide-react";
import IckbOrderInfo from "./IckbOrderInfo";
import { IckbModal } from "./IckbModal";
import { useTranslation } from "react-i18next";
import { IckbStep } from "./IckbStep";

const IckbActiveOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const { t } = useTranslation();
    const { isBusy, convert } = useIckbTransaction();
    // Collect is a conversion of zero, which collects what is ready (filled orders, ones the
    // bot won't fill, receipts, matured withdrawals); fillable orders keep waiting for the bot.
    const collect = () => convert("ckb-to-ickb", BigInt(0));
    const [infoOpen, setInfoOpen] = useState(false);
    // What the cards list, for the tooltip and the phone's modal: each badge state under its
    // badge's own label, so the two never read differently.
    const info = IckbOrderInfo({
        whatAreActiveOrders: t("ickbOrderInfo.whatAreActiveOrders"),
        desc: t("ickbOrderInfo.desc"),
        states: (["none", "some", "all"] as const).map((state) => ({
            state,
            label: t("ickbOrderInfo.stateLabel", { state: t(`ickbOrderItem.${state}`) }),
            desc: t(`ickbOrderInfo.${state}`),
        })),
        tip: t("ickbOrderInfo.tip"),
        tipDesc: t("ickbOrderInfo.tipDesc"),
    });

    return (
        <>
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                {/* Phase 2 heads the card; its info tells what the cards below are. The tooltip
                    from sm, a modal on a phone. */}
                <IckbStep n={2} className="mb-4">
                    <a className="hidden sm:flex" data-tooltip-id="order-tooltip">
                        <Info className="w-5 h-5 cursor-pointer" />
                    </a>
                    <a className="flex sm:hidden" onClick={() => setInfoOpen(true)}>
                        <Info className="w-5 h-5 cursor-pointer" />
                    </a>
                </IckbStep>
                {state.positions.length > 0 ?
                    <div className="grid gap-2">
                        {state.positions.map((position) => <IckbConvertingItem key={`${position.txHash}/${position.direction}`} position={position} />)}
                    </div>
                    : <div className="flex items-center justify-center bg-gray-800 rounded-lg p-4">
                        <p className="text-gray-400">{t("ickbActiveOrders.noActiveOrders")}</p>
                    </div>
                }
                {/* The phase ends with its action, as the form ends with Request conversion. */}
                {state.hasCollectable &&
                        <button
                            className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
                            onClick={collect}
                            disabled={isBusy}
                        >
                            {t("ickbActiveOrders.extract")}
                        </button>}
            </div>
            <Tooltip id="order-tooltip" openOnClick place="bottom" {...tooltipLook}>
                {info}
            </Tooltip>
            {infoOpen&& <IckbModal isOpen={infoOpen} onClose={()=>setInfoOpen(false)} infos={info} />}
             

        </>
    )
}
export default IckbActiveOrders;
