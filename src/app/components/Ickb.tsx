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

      {/* A grid from 2xl, so IckbForm's three columns come out equal: as flex items the form card,
          the only one with its own padding, ended up that much wider. */}
      <div className="flex flex-col flex-grow lg:flex-row lg:items-stretch gap-6 2xl:grid 2xl:grid-cols-3 2xl:items-start">

        {state ? <IckbForm state={state} /> : isError ? (
          <div className="h-full w-full flex items-center justify-center">
            <p className="text-gray-400">{t("ickbForm.stateError")}</p>
          </div>
        ) : (
          // As DashboardProfile stands in for its card: one SkeletonLoader per card of IckbForm,
          // Request on the left, Collect over Completed on the right, in IckbForm's columns.
          <>
            <div className="space-y-6 flex flex-col flex-1">
              <SkeletonLoader showHeader={false} itemCount={4} />
            </div>
            <div className="space-y-6 flex flex-col flex-1 2xl:contents">
              <SkeletonLoader showHeader={false} itemCount={1} />
              <SkeletonLoader showHeader={false} itemCount={3} />
            </div>
          </>
        )}

      </div>
      

    </>
  )
}

export default Ickb;
