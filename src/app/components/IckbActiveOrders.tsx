import React, { useState } from "react";
import { ickb } from "@ickb/sdk";
import { IckbOrderItem } from "./IckbOrderItem";
import { IckbRecepitsItems } from "./IckbRecepitsItems";
import { useIckbTransaction } from "@/context/IckbTransactionProvider";
import ReactDOMServer from "react-dom/server";
import { Info } from "lucide-react";
import IckbOrderInfo from "./IckbOrderInfo";
import { IckbModal } from "./IckbModal";
import { useTranslation } from "react-i18next";

const IckbActiveOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const { t } = useTranslation();
    const { isBusy, convert } = useIckbTransaction();
    const orders = [...state.availableOrders, ...state.pendingOrders];
    // Collect is a conversion of zero, which collects what is ready (filled orders, ones the
    // bot won't fill, receipts, matured withdrawals); fillable orders keep waiting for the bot.
    const collect = () => convert("ckb-to-ickb", BigInt(0));
    const [infoOpen, setInfoOpen] = useState(false);

    return (
        <>
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                <h3 className="text-xl font-play font-bold mb-4 flex items-center justify-between">
                    <span className="flex items-center">{t("ickbActiveOrders.activeOrders")}
                    <a
                        className="hidden sm:flex"
                        data-tooltip-id="order-tooltip"
                        data-tooltip-html={ReactDOMServer.renderToStaticMarkup(IckbOrderInfo({ whatAreActiveOrders: t("ickbOrderInfo.whatAreActiveOrders"), desc: t("ickbOrderInfo.desc"), pendingOrders: t("ickbOrderInfo.pendingOrders"), pendingOrdersDesc: t("ickbOrderInfo.pendingOrdersDesc"), completedOrders: t("ickbOrderInfo.completedOrders"), completedOrdersDesc: t("ickbOrderInfo.completedOrdersDesc"), tip: t("ickbOrderInfo.tip"), tipDesc: t("ickbOrderInfo.tipDesc") }))}
                    >
                        <Info className="w-5 h-5 cursor-pointer ml-1 inline-block" />
                    </a>
                    <a
                        className="flex sm:hidden"
                        onClick={()=>{setInfoOpen(true)}}
                    >
                        <Info className="w-5 h-5 cursor-pointer ml-1 inline-block" />
                    </a>
                    </span>
                    {state.hasCollectable &&
                        <button
                            className="ml-2 hidden h-[36px] w-[123px] items-center justify-center rounded-lg bg-melt-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-melt-gradient-hover disabled:melt-disabled-gradient disabled:hover:bg-btn-gradient sm:flex"

                            onClick={collect}
                            disabled={isBusy}
                        >
                            {t("ickbActiveOrders.extract")}
                        </button>}
                </h3>
                {orders.length > 0 &&
                    <div className="grid lg:grid-cols-2 gap-2">
                        {orders.map((order) => (
                            <IckbOrderItem
                                key={order.master.cell.outPoint.toHex()}
                                order={order}
                                state={state}
                            />
                        ))}
                    </div>
                }
                {orders.length === 0 && state.receipts.length === 0 &&
                    <div className="flex items-center justify-center bg-gray-800 rounded-lg p-4">
                        <p className="text-gray-400">{t("ickbActiveOrders.noActiveOrders")}</p>
                    </div>
                }
                {state.receipts.length ?
                    <div className={orders.length > 0 ? "border-t border-white/20 mt-4 pt-2" : ""}>
                        {state.receipts.map((receipt) => (
                            <IckbRecepitsItems
                                key={receipt.cell.outPoint.toHex()}
                                receipt={receipt}
                                state={state}
                            />
                        ))}
                    </div>
                    : <></>}
                    {state.hasCollectable &&

                        <button
                            className="flex h-[44px] w-full items-center justify-center rounded-lg bg-melt-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-melt-gradient-hover disabled:melt-disabled-gradient disabled:hover:bg-btn-gradient mt-4 sm:hidden"
                            onClick={collect}
                            disabled={isBusy}
                        >
                            {t("ickbActiveOrders.extract")}
                        </button>}
            </div>
            {infoOpen&& <IckbModal isOpen={infoOpen} onClose={()=>setInfoOpen(false)} infos={IckbOrderInfo({ whatAreActiveOrders: t("ickbOrderInfo.whatAreActiveOrders"), desc: t("ickbOrderInfo.desc"), pendingOrders: t("ickbOrderInfo.pendingOrders"), pendingOrdersDesc: t("ickbOrderInfo.pendingOrdersDesc"), completedOrders: t("ickbOrderInfo.completedOrders"), completedOrdersDesc: t("ickbOrderInfo.completedOrdersDesc"), tip: t("ickbOrderInfo.tip"), tipDesc: t("ickbOrderInfo.tipDesc") })} />}
             

        </>
    )
}
export default IckbActiveOrders;
