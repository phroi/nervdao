import React from "react";
import { Download, Info } from "lucide-react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";
import { formatBalance } from "@/utils/stringUtils";

/** A receipt is ready from its deposit block: the next transaction turns it into iCKB. */
export function IckbRecepitsItems({ receipt, state }: { receipt: ickb.ReceiptCell; state: ickb.State }) {
    const { t } = useTranslation();
    const { createdAt } = ickb.datesOf(state, receipt);
    return (
        <div className="flex items-center justify-between py-2 ">
            <div className="flex items-center">
                <div className={"bg-green-600 rounded-full p-2 mr-3"}>
                    <Download className="w-4 h-4" />

                </div>
                <div>
                    <p className="text-white font-work-sans flex items-center"> <span>{t("ickbRecepitsItems.depositIntoNervosDAO")}</span>
                        <a data-tooltip-id="my-tooltip" data-tooltip-content={t("ickbRecepitsItems.depositTooltip")}>
                            <Info className="w-4 h-4 cursor-pointer ml-2" />
                        </a>
                    </p>
                    <p className="text-gray-400 font-work-sans text-sm">{new Date(Number(createdAt)).toLocaleString()}</p>
                </div>
            </div>
            <div className="text-white font-work-sans text-body-2 flex items-center" >
                <div className="mr-4">
                    <p className="text-base font-bold font-play ">
                        {formatBalance(ccc.fixedPointToString(receipt.udtValue))} iCKB
                    </p>
                </div>


            </div>
        </div>
    );
}
