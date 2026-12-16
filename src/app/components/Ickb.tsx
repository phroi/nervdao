'use client'
import React from "react";
import IckbForm from "./IckbForm";
import SkeletonLoader from "./SkeletonLoader";
import { useTranslation } from "react-i18next";
import { useIckbState } from "@/cores/ickb";
import { IckbStats } from "./IckbTitle";

const Ickb: React.FC = () => {
  const { data: state, isError } = useIckbState();
  const { t } = useTranslation();
  // A grid from 2xl, so IckbForm's three columns come out equal: as flex items the form card,
  // the only one with its own padding, ended up that much wider.
  return (
    <>
      {/* Below lg the title row has no room for both figures beside the wallet and language
          buttons, so they take a row under it. */}
      {state && <IckbStats state={state} className="flex lg:hidden -mt-1 mb-4" />}
      <div className="flex flex-col flex-grow lg:flex-row lg:items-stretch gap-6 2xl:grid 2xl:grid-cols-3 2xl:items-start">
        {state ? <IckbForm state={state} /> : isError ? (
          <div className="h-full w-full flex items-center justify-center">
            <p className="text-gray-400">{t("ickbForm.stateError")}</p>
          </div>
        ) : (
          // One skeleton per IckbForm card, in its columns, as DashboardProfile's.
          <>
            <div className="flex flex-col flex-1">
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
