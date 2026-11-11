import React, { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Info, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { sanitizeNumericInput } from "@/utils/stringUtils";
import { conversionFailureMessage, identityKey } from "@/cores/ickb";
import { useIckbTransaction } from "@/context/IckbTransactionProvider";
import { ButtonLoadingContent } from "./ButtonLoadingContent";

// The preview completes a real transaction, so it follows the amount only once typing settles.
const PREVIEW_SETTLE_MS = 300;
const ONE = ccc.fixedPointFrom(1);

function amountOf(text: string): bigint {
  try {
    return ccc.fixedPointFrom(text === "" ? "0" : text);
  } catch {
    return BigInt(0);
  }
}

/** The deposit (CKB to iCKB) and withdraw (iCKB to CKB) tab: the same flow, each its own texts. */
const IckbConvert: React.FC<{
  state: ickb.State;
  direction: ickb.ConversionDirection;
}> = ({ state, direction }) => {
  const isCkb = direction === "ckb-to-ickb";
  const ns = isCkb ? "ickbDeposit" : "ickbWithdraw";
  const [inUnit, outUnit] = isCkb ? ["CKB", "iCKB"] : ["iCKB", "CKB"];
  const convertible = isCkb ? state.ckbConvertible : state.ickbConvertible;
  const available = isCkb ? state.ckbAvailable : state.ickbAvailable;
  // The balances count the converting positions; available counts only what is collectable.
  const converting = isCkb
    ? state.ckbBalance - state.ckbAvailable
    : state.ickbBalance - state.ickbAvailable;

  const { t } = useTranslation();
  const signer = ccc.useSigner();
  const { isBusy, pendingHash, convert, recheck } = useIckbTransaction();
  const [text, setText] = useState("");
  const [settledText, setSettledText] = useState("");
  useEffect(() => {
    const handler = setTimeout(() => setSettledText(text), PREVIEW_SETTLE_MS);
    return () => clearTimeout(handler);
  }, [text]);
  const amount = amountOf(text);
  const settled = amountOf(settledText);
  // Quotes at the SDK's default order fee; zero is unrepresentable and quotes nothing.
  const rate = ickb.quoteConversion(state.exchangeRatio, direction, ONE);
  const quote = ickb.quoteConversion(state.exchangeRatio, direction, amount);

  const preview = useQuery({
    queryKey: [
      "ickbPreview",
      identityKey(signer),
      identityKey(state),
      direction,
      String(settled),
    ],
    queryFn:
      signer && settled > BigInt(0)
        ? () =>
            ickb.buildConversionTransaction(signer, state, direction, settled)
        : skipToken,
    // A send builds again from a fresh read; meanwhile the preview stays as it was.
    enabled: !isBusy && !pendingHash,
    retry: false,
  });
  const built = preview.data;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = sanitizeNumericInput(e.target.value);
    setText(
      amountOf(value) > convertible
        ? ccc.fixedPointToString(convertible)
        : value,
    );
  };

  const handleSubmit = async () => {
    if (pendingHash) {
      await recheck();
      return;
    }
    await convert(direction, amount);
    setText("");
  };

  const buttonText = (() => {
    if (isBusy) {
      return (
        <ButtonLoadingContent>
          {pendingHash ? t("depositForm.pending") : t(`${ns}.toBeConfirmed`)}
        </ButtonLoadingContent>
      );
    }
    if (pendingHash) {
      return t("ickbTx.checkAgain");
    }
    if (text === "") {
      return t(`${ns}.enterAmount`);
    }
    return t(isCkb ? "ickbDeposit.swap" : "ickbWithdraw.withdraw");
  })();

  return (
    <>
      <div className="flex flex-col sm:flex-row font-play mb-4 mt-8 text-left">
        <div className="block sm:basis-1/2">
          <p className="text-gray-400 mb-2 flex items-center">
            <span className="w-2 h-2 bg-green-500 mr-2"></span>
            {t(
              isCkb
                ? "ickbDeposit.ckbAvailable"
                : "ickbWithdraw.withdrawableIckb",
            )}
          </p>
          <p className="text-2xl font-bold font-play mb-4">
            {ccc.fixedPointToString(available)}{" "}
            <span className="text-base font-normal">{inUnit}</span>
          </p>
        </div>
        <div className="block sm:basis-1/2">
          <p className="text-gray-400 mb-2 flex items-center">
            <span className={"w-2 h-2 bg-yellow-500 mr-2"}></span>
            {t(`${ns}.pending`)}
            {isCkb && (
              <Info
                size={16}
                className="ml-1 inline-block"
                data-tooltip-id="my-tooltip"
                data-tooltip-html={t("ickbDeposit.pendingTooltip")}
              />
            )}
          </p>
          <p className="text-2xl font-bold font-play mb-4 flex items-center">
            <span>
              {ccc.fixedPointToString(converting)}{" "}
              <span className="text-base font-normal">{inUnit}</span>
            </span>
          </p>
        </div>
      </div>
      <div className="relative mb-4 flex">
        <input
          className="w-full text-left rounded border-white/10 focus:border-cyan-500 bg-white/5 hover:bg-white/10 focus:bg-white/5 text-base p-3 mt-1 pr-16 pl-14"
          type="text"
          inputMode="decimal"
          value={text}
          onChange={handleAmountChange}
          placeholder="0"
        />
        <img
          src={isCkb ? "/svg/icon-ckb.svg" : "/svg/icon-ickb-2.svg"}
          className="absolute left-4 top-[18px]"
          alt={inUnit}
        />
        <span
          className="absolute right-4 top-[7px] p-3 flex items-center text-teal-500 cursor-pointer"
          onClick={() => setText(ccc.fixedPointToString(convertible))}
        >
          {t("common.max")}
        </span>
      </div>
      <p className="text-center text-large font-bold text-cyan-500 mb-4 pb-2 ">
        1 {inUnit} ≈{" "}
        {rate.ok ? ccc.fixedPointToString(rate.convertedAmount) : "-"} {outUnit}
      </p>
      <div className="flex justify-between my-3 text-base">
        <span>{t(`${ns}.receive`)}</span>
        <span>
          ≈
          {ccc.fixedPointToString(quote.ok ? quote.convertedAmount : BigInt(0))}{" "}
          {outUnit}
        </span>
      </div>
      {amount > BigInt(0) && (built || preview.isError) && (
        <div className="rounded border border-yellow-500 p-4 bg-yellow-500/[.12] my-3">
          <h3 className="text-lg flex items-center">
            <TriangleAlert size={24} className="block mr-1" />
            <span className="block">{t(`${ns}.note`)}</span>
          </h3>
          <ul className="mt-2 text-sm">
            {built?.ok && (
              <>
                <li className="list-disc list-inside">
                  {t(
                    built.conversionKind === "order"
                      ? "ickbTxInfo.order"
                      : "ickbTxInfo.directPlusOrder",
                  )}
                </li>
                <li className="list-disc list-inside">
                  {t("ickbTxInfo.orderFee", {
                    fee: ccc.fixedPointToString(
                      quote.ok ? quote.ckbFee : BigInt(0),
                    ),
                  })}
                </li>
                <li className="list-disc list-inside">
                  {t("ickbTxInfo.orderCells", {
                    amount: ccc.fixedPointToString(built.orderOccupiedCapacity),
                  })}
                </li>
                <li className="list-disc list-inside">
                  {t("ickbTxInfo.networkFee", {
                    fee: ccc.fixedPointToString(built.plannedFee),
                  })}
                </li>
                <li className="list-disc list-inside">
                  {t("ickbTxInfo.estimatedReady", {
                    date: new Date(
                      Number(built.estimatedMaturity),
                    ).toLocaleString(),
                  })}
                </li>
                {state.hasCollectable && (
                  <li className="list-disc list-inside">
                    {t("ickbTxInfo.collectsReady")}
                  </li>
                )}
              </>
            )}
            {built && !built.ok && (
              <li className="list-disc list-inside text-red-500">
                {conversionFailureMessage(t, built, direction)}
              </li>
            )}
            {preview.isError && (
              <li className="list-disc list-inside text-red-500">
                {t("ickbTx.unexpectedError")}
              </li>
            )}
          </ul>
        </div>
      )}
      <button
        onClick={handleSubmit}
        className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
        // Converting zero would only collect; the Extract button owns that.
        disabled={
          isBusy ||
          (!pendingHash && (amount === BigInt(0) || built?.ok === false))
        }
      >
        {buttonText}
      </button>
    </>
  );
};

export default IckbConvert;
