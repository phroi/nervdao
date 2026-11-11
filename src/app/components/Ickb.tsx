'use client'
import React from "react";
import IckbForm from "./IckbForm";
import { Tooltip } from "react-tooltip";
import { MutatingDots } from "react-loader-spinner";
import { useTranslation } from "react-i18next";
import { useIckbState } from "@/cores/ickb";

const Ickb: React.FC = () => {
  const { data: state, isError } = useIckbState();
  const { t } = useTranslation();
  return (
    <>

      <div className="flex flex-col flex-grow lg:flex-row lg:items-stretch gap-6">

        {state ? <IckbForm state={state} /> : <div className="h-full w-full flex  items-center justify-center">
          {isError ? <p className="text-gray-400">{t("ickbForm.stateError")}</p> : <MutatingDots
            visible={true}
            height="120"
            color="rgba(71,255,246,1)"
            secondaryColor="rgba(71,255,246,0.8)"

            width="120"
            ariaLabel="fidget-spinner-loading"
            wrapperStyle={{}}
            wrapperClass="fidget-spinner-wrapper"
          />}
        </div>
        }

      </div>
      <Tooltip id="my-tooltip" />
      <Tooltip id="order-tooltip"
        openOnClick
        place={"bottom"}
        style={{
          color: "#fff",
          borderRadius: '8px',
          borderWidth: '1px',
          borderColor: '#FFFFFF33',
          pointerEvents: 'inherit',
          boxShadow: ' 0px 4px 6px -2px #88888814,0px 10px 15px -3px #8888881F',
        }} />
      

    </>
  )
}

export default Ickb;
