import React, { useState } from "react";
import { ickb } from "@ickb/sdk";
import IckbConvert from "./IckbConvert";
import IckbStatus from "./IckbStatus";
import { IckbMaturityItems } from "./IckbMaturityItems";
import IckbActiveOrders from "./IckbActiveOrders";
import IckbHistoryOrders from "./IckbHistoryOrders";
import { useTranslation } from "react-i18next";

const IckbForm: React.FC<{ state: ickb.State }> = ({ state }) => {
    const [status, setStatus] = useState<string>("deposit");
    const { t } = useTranslation();
    const withdrawals = [...state.readyWithdrawals, ...state.pendingWithdrawals];
    return (
        <>
            <div className="space-y-6 flex flex-col flex-1">
                <div className="bg-gray-800 rounded-lg p-6">
                    <div className="flex flex-row font-play mb-6 border border-[#777] rounded-lg text-center">
                        <div className={`basis-1/2 py-4 rounded-l-lg cursor-pointer  ${status === 'deposit' && 'bg-btn-gradient text-gray-800 font-bold'}`} onClick={() => setStatus('deposit')}>{t("ickbForm.deposit")}</div>
                        <div className={`basis-1/2 py-4 rounded-r-lg cursor-pointer  ${status === 'withdraw' && 'bg-btn-gradient text-gray-800 font-bold'}`} onClick={() => setStatus('withdraw')}>{t("ickbForm.withdraw")}</div>
                    </div>
                    <div className={status === 'deposit' ? 'block' : 'hidden'}><IckbConvert state={state} direction="ckb-to-ickb" /></div>
                    <div className={status !== 'deposit' ? 'block' : 'hidden'}><IckbConvert state={state} direction="ickb-to-ckb" /></div>
                </div>
                {withdrawals.length > 0 &&
                    <div className="bg-gray-900 rounded-lg p-4 flex flex-col">
                        <h3 className="text-xl font-play font-bold mb-4">{t("ickbForm.pendingNervosDAOWithdraw")}</h3>
                        <div>
                            {withdrawals.map((group) => (
                                <IckbMaturityItems
                                    key={group.owner.cell.outPoint.toHex()}
                                    group={group}
                                    state={state}
                                />
                            ))}
                        </div>
                    </div>
                }
                {/* As on the Deposit page: history under the form on wide screens, last on narrow ones. */}
                <IckbHistoryOrders className="flex-grow hidden lg:flex" />
            </div>
            <div className="space-y-6 flex flex-col flex-1">
                <IckbActiveOrders state={state} />
                <IckbStatus state={state} />
            </div>
            <IckbHistoryOrders className="flex-grow lg:hidden" />
        </>
    );
};

export default IckbForm;
