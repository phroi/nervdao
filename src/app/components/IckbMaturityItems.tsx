import React from "react";
import { Download, Info } from "lucide-react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { formatBalance } from "@/utils/stringUtils";

export function IckbMaturityItems({ group, state }: { group: ickb.WithdrawalGroup; state: ickb.State }) {
    const { t } = useTranslation();
    const { createdAt, readyAt } = ickb.datesOf(group, state);
    return (
        <div className="flex items-center justify-between py-2 ">
            <div className="flex items-center">
                <div className={"bg-green-600 rounded-full p-2 mr-3"}>
                    <Download className="w-4 h-4" />

                </div>
                <div>
                    <p className="text-white font-work-sans text-body-2 flex items-center"> {t("ickbMaturityItems.withdrawFromNervosDAO")}
                        <a data-tooltip-id="my-tooltip" data-tooltip-content={t("ickbMaturityItems.withdrawTooltip")}>
                            <Info className="w-4 h-4 cursor-pointer ml-2" />
                        </a>
                    </p>
                    <p className="text-gray-400 font-work-sans text-sm">{new Date(Number(createdAt)).toLocaleString()}</p>
                </div>
            </div>
            <div className="text-white font-work-sans text-body-2 flex items-center" >
                <div className="mr-4">
                    <p className="text-base font-bold font-play ">
                        {/* The request and its owner cell both return to the wallet at the claim. */}
                        {formatBalance(ccc.fixedPointToString(group.ckbValue))} CKB
                    </p>
                    <p>
                        {readyAt <= state.tip.timestamp
                            ? `(${t("ickbMaturityItems.matured")})`
                            : t("ickbMaturityItems.readyAt", { date: new Date(Number(readyAt)).toLocaleString() })}
                    </p>
                </div>


            </div>
        </div>
    );
}
