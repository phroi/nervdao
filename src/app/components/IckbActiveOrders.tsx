import React, { useState } from "react";
import { ickb } from "@ickb/sdk";
import { IckbConvertingItem } from "./IckbConvertingItem";
import { useIckbTransaction } from "@/context/IckbTransactionProvider";
import ReactDOMServer from "react-dom/server";
import { Info } from "lucide-react";
import IckbOrderInfo from "./IckbOrderInfo";
import { IckbModal } from "./IckbModal";
import { useTranslation } from "react-i18next";

const IckbActiveOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const { t } = useTranslation();
    const { isBusy, convert } = useIckbTransaction();
    const isReady = (readyAt: bigint) => readyAt <= state.tip.timestamp;
    // Orders, and the direct parts of conversions: a withdrawal returns CKB, a receipt iCKB, so
    // each shows what collecting it returns. Newest first, keeping one conversion's parts together.
    const items = [
        ...[...state.availableOrders, ...state.pendingOrders].map((order) => {
            const isCkb2Udt = order.order.data.info.isCkb2Udt();
            const dates = ickb.datesOf(state, order);
            return {
                key: order.master.cell.outPoint.toHex(),
                isCkb2Udt,
                // What the order offered when minted: its origin, since every fill replaces the order cell.
                amount: isCkb2Udt ? order.origin.ckbUnoccupied : order.origin.udtValue,
                unit: isCkb2Udt ? "CKB" as const : "iCKB" as const,
                ...dates,
                isCollectable: isReady(dates.readyAt),
            };
        }),
        ...[...state.readyWithdrawals, ...state.pendingWithdrawals].map((group) => ({
            key: group.owner.cell.outPoint.toHex(),
            isCkb2Udt: false,
            // The request and its owner cell both return to the wallet at the claim.
            amount: group.ckbValue,
            unit: "CKB" as const,
            ...ickb.datesOf(state, group),
            isCollectable: state.readyWithdrawals.includes(group),
        })),
        ...state.receipts.map((receipt) => {
            const dates = ickb.datesOf(state, receipt);
            return {
                key: receipt.cell.outPoint.toHex(),
                isCkb2Udt: true,
                amount: receipt.udtValue,
                unit: "iCKB" as const,
                ...dates,
                isCollectable: isReady(dates.readyAt),
            };
        }),
    ].sort((a, b) => Number(b.createdAt - a.createdAt));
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
                            className="ml-2 hidden h-[36px] w-[123px] items-center justify-center rounded-lg bg-melt-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-melt-gradient-hover disabled:opacity-50 disabled:hover:bg-melt-gradient sm:flex"

                            onClick={collect}
                            disabled={isBusy}
                        >
                            {t("ickbActiveOrders.extract")}
                        </button>}
                </h3>
                {items.length > 0 ?
                    <div className="grid gap-2">
                        {items.map(({ key, ...item }) => <IckbConvertingItem key={key} {...item} />)}
                    </div>
                    : <div className="flex items-center justify-center bg-gray-800 rounded-lg p-4">
                        <p className="text-gray-400">{t("ickbActiveOrders.noActiveOrders")}</p>
                    </div>
                }
                    {state.hasCollectable &&

                        <button
                            className="flex h-[44px] w-full items-center justify-center rounded-lg bg-melt-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-melt-gradient-hover disabled:opacity-50 disabled:hover:bg-melt-gradient mt-4 sm:hidden"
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
