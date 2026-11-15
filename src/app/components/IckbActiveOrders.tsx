import React from "react";
import { ickb } from "@ickb/sdk";
import { IckbConversionRow } from "./IckbConversionRow";
import { useIckbTransaction } from "@/context/IckbTransactionProvider";
import IckbOrderInfo from "./IckbOrderInfo";
import { useTranslation } from "react-i18next";
import { IckbStep } from "./IckbStep";
import { ButtonLoadingContent } from "./ButtonLoadingContent";

const IckbActiveOrders: React.FC<{ state: ickb.State }> = ({ state }) => {
    const { t } = useTranslation();
    const { isBusy, convert } = useIckbTransaction();
    // Collect is a conversion of zero, which collects what is ready (filled orders, ones the
    // bot won't fill, receipts, matured withdrawals); fillable orders keep waiting for the bot.
    const collect = () => convert("ckb-to-ickb", BigInt(0));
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
                    <div className="flex flex-col">
                        {state.positions.map((position) => (
                            <IckbConversionRow
                                key={`${position.txHash}/${position.direction}`}
                                txHash={position.txHash}
                                direction={position.direction}
                                amount={position.amount}
                                at={position.createdAt}
                                position={position}
                            />
                        ))}
                    </div>
                    : <div className="flex items-center justify-center bg-gray-800 rounded-lg p-4">
                        <p className="text-gray-400">{t("ickbActiveOrders.noActiveOrders")}</p>
                    </div>
                }
                {/* The phase ends with its action, as the form ends with Request conversion. */}
                {state.hasCollectable &&
                        <button
                            className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-80 disabled:hover:bg-btn-gradient"
                            onClick={collect}
                            disabled={isBusy}
                        >
                            {/* Busy as the Request button reads, so an action started here
                                says so here too, where a phone's screen is. */}
                            {isBusy ? (
                                <ButtonLoadingContent>{t("ickbRequest.toBeConfirmed")}</ButtonLoadingContent>
                            ) : (
                                t("ickbActiveOrders.extract")
                            )}
                        </button>}
            </div>
    )
}
export default IckbActiveOrders;
