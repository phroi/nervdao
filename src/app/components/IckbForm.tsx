import React, { useState } from "react";
import { ickb } from "@ickb/sdk";
import { ArrowRight } from "lucide-react";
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
                <div className="bg-gray-900 rounded-lg p-6">
                    <div className="flex flex-row font-play mb-4 mt-4 border border-[#777] rounded-lg text-center">
                        <div className={`basis-1/2 py-4 rounded-l-lg cursor-pointer  ${status === 'deposit' && 'bg-cyan-500 text-gray-800 font-bold'}`} onClick={() => setStatus('deposit')}><Direction from="CKB" to="iCKB" /></div>
                        <div className={`basis-1/2 py-4 rounded-r-lg cursor-pointer  ${status === 'withdraw' && 'bg-cyan-500 text-gray-800 font-bold'}`} onClick={() => setStatus('withdraw')}><Direction from="iCKB" to="CKB" /></div>
                    </div>
                    <div className={status === 'deposit' ? 'block' : 'hidden'}><IckbConvert state={state} direction="ckb-to-ickb" /></div>
                    <div className={status !== 'deposit' ? 'block' : 'hidden'}><IckbConvert state={state} direction="ickb-to-ckb" /></div>
                </div>
                {withdrawals.length > 0 &&
                    <div className="bg-gray-900 rounded-lg p-6 flex flex-col  mt-6">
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
            </div>
            <div className="flex-1 flex-row">
                <IckbActiveOrders state={state} />
                <IckbStatus state={state} />
                <IckbHistoryOrders />
            </div>
        </>
    );
};

// An icon, not a "→" in the text: the glyph sits off the middle of the tab font.
const Direction: React.FC<{ from: string; to: string }> = ({ from, to }) => (
    <span className="inline-flex items-center gap-1.5">
        {from}
        <ArrowRight size={16} aria-hidden="true" />
        {to}
    </span>
);

export default IckbForm;
