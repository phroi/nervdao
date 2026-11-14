'use client'
import React from "react";
import IckbForm from "./IckbForm";
import SkeletonLoader from "./SkeletonLoader";
import { useTranslation } from "react-i18next";
import { useIckbState } from "@/cores/ickb";

const Ickb: React.FC = () => {
  const { data: state, isError } = useIckbState();
  const { t } = useTranslation();
  return (
    <>

      <div className="flex flex-col flex-grow lg:flex-row lg:items-stretch gap-6">

        {state ? <IckbForm state={state} /> : isError ? (
          <div className="h-full w-full flex items-center justify-center">
            <p className="text-gray-400">{t("ickbForm.stateError")}</p>
          </div>
        ) : (
          // As DashboardProfile stands in for its card: one SkeletonLoader per card of IckbForm's two columns.
          <>
            <div className="space-y-6 flex flex-col flex-1">
              <SkeletonLoader showHeader={false} itemCount={3} />
              <SkeletonLoader showHeader={false} itemCount={3} />
            </div>
            <div className="space-y-6 flex flex-col flex-1">
              <SkeletonLoader showHeader={false} itemCount={1} />
            </div>
          </>
        )}

      </div>
      

    </>
  )
}

export default Ickb;
