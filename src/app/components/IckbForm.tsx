import React, { useState } from "react";
import { ickb } from "@ickb/sdk";
import IckbConvert from "./IckbConvert";
import IckbStatus from "./IckbStatus";
import IckbActiveOrders from "./IckbActiveOrders";
import IckbHistoryOrders from "./IckbHistoryOrders";
import { useTranslation } from "react-i18next";
import { directionIcons } from "@/cores/ickb";

const directions = ["ckb-to-ickb", "ickb-to-ckb"] as const;

const IckbForm: React.FC<{ state: ickb.State }> = ({ state }) => {
    const [selected, setSelected] = useState<ickb.ConversionDirection>("ckb-to-ickb");
    const { t } = useTranslation();
    return (
        <>
            <div className="space-y-6 flex flex-col flex-1">
                <div className="bg-gray-800 rounded-lg p-6">
                    <div className="flex flex-row font-play mb-6 border border-[#777] rounded-lg">
                        {directions.map((direction, i) => {
                            const Icon = directionIcons[direction];
                            return (
                                <div
                                    key={direction}
                                    className={`basis-1/2 py-4 flex items-center justify-center cursor-pointer ${i === 0 ? "rounded-l-lg" : "rounded-r-lg"} ${selected === direction ? "bg-btn-gradient text-gray-800 font-bold" : ""}`}
                                    onClick={() => setSelected(direction)}
                                >
                                    <Icon className="w-5 h-5 mr-2" />
                                    {t(`ickbDirection.${direction}`)}
                                </div>
                            );
                        })}
                    </div>
                    {directions.map((direction) => (
                        <div key={direction} className={selected === direction ? "block" : "hidden"}>
                            <IckbConvert state={state} direction={direction} />
                        </div>
                    ))}
                </div>
                <IckbStatus state={state} />
            </div>
            <div className="space-y-6 flex flex-col flex-1">
                <IckbActiveOrders state={state} />
                <IckbHistoryOrders />
            </div>
        </>
    );
};

export default IckbForm;
