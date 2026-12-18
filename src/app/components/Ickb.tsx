'use client'
import React from "react";
import IckbForm from "./IckbForm";
import { IckbFormSkeleton } from "./IckbSkeleton";
import { useTranslation } from "react-i18next";
import { useIckbState } from "@/cores/ickb";
import { IckbStats } from "./IckbTitle";

const Ickb: React.FC = () => {
  const { data: state, isError } = useIckbState(true);
  const { t } = useTranslation();
  // A grid from 2xl, so IckbForm's three columns come out equal: as flex items the form card,
  // the only one with its own padding, ended up that much wider.
  return (
    <>
      {/* Below lg the title row has no room for both figures beside the wallet and language
          buttons, so they take a row under it, held at its height while loading. Below sm
          they stack: side by side they wrap at some widths and in some languages only, which
          a loading row of fixed height could not match. */}
      {state ? <IckbStats state={state} className="flex flex-col sm:flex-row lg:hidden -mt-1 mb-4" /> : !isError && (
        <div className="flex flex-col sm:flex-row lg:hidden -mt-1 mb-4 gap-x-4 gap-y-1 animate-pulse">
          <div className="my-1 h-5 w-40 rounded bg-gray-800" />
          <div className="my-1 h-5 w-24 rounded bg-gray-800" />
        </div>
      )}
      <div className="flex flex-col flex-grow lg:flex-row lg:items-stretch gap-6 2xl:grid 2xl:grid-cols-3 2xl:items-start">
        {state ? <IckbForm state={state} /> : isError ? (
          <div className="h-full w-full flex items-center justify-center">
            <p className="text-gray-400">{t("ickbForm.stateError")}</p>
          </div>
        ) : <IckbFormSkeleton />}
      </div>
    </>
  )
}

export default Ickb;
