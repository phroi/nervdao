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
import { Amount } from "./Amount";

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

/** The CKB to iCKB and iCKB to CKB tabs: the same flow, each its own texts. */
const IckbConvert: React.FC<{
  state: ickb.State;
  direction: ickb.ConversionDirection;
}> = ({ state, direction }) => {
  const isCkb = direction === "ckb-to-ickb";
  const ns = isCkb ? "ickbDeposit" : "ickbWithdraw";
  const [inUnit, outUnit] = isCkb ? ["CKB", "iCKB"] : ["iCKB", "CKB"];
  const convertible = isCkb ? state.ckbConvertible : state.ickbConvertible;
  const [native, available, balance] = isCkb
    ? [state.ckbNative, state.ckbAvailable, state.ckbBalance]
    : [state.ickbNative, state.ickbAvailable, state.ickbBalance];
  // As the iCKB DApp shows them: what the wallet holds, then what a conversion still holds,
  // collectable when all of it returns with the next transaction, else converting.
  const held = balance - native;
  const isCollectable = held > BigInt(0) && balance === available;

  const { t } = useTranslation();
  const signer = ccc.useSigner();
  const { isBusy, convert } = useIckbTransaction();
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
    enabled: !isBusy,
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
    await convert(direction, amount);
    setText("");
  };

  const buttonText = (() => {
    if (isBusy) {
      return (
        <ButtonLoadingContent>{t(`${ns}.toBeConfirmed`)}</ButtonLoadingContent>
      );
    }
    if (text === "") {
      return t(`${ns}.enterAmount`);
    }
    return t(isCkb ? "ickbDeposit.swap" : "ickbWithdraw.withdraw");
  })();

  return (
    <>
      <div className="flex flex-wrap gap-x-12 mb-2">
        <div>
          <p className="text-gray-400 mb-2">
            {t(
              isCkb
                ? "ickbDeposit.ckbAvailable"
                : "ickbWithdraw.withdrawableIckb",
            )}
          </p>
          <p className="text-2xl font-bold font-play mb-4">
            {ccc.fixedPointToString(native)} {inUnit}
          </p>
        </div>
        <div>
          <p className="text-gray-400 mb-2 flex items-center">
            {t(isCollectable ? `${ns}.collectable` : `${ns}.pending`)}
            {isCkb && (
              <Info
                size={16}
                className="ml-1 inline-block"
                data-tooltip-id="my-tooltip"
                data-tooltip-html={t("ickbDeposit.pendingTooltip")}
              />
            )}
          </p>
          <p className="text-2xl font-bold font-play mb-4">
            {ccc.fixedPointToString(held)} {inUnit}
          </p>
        </div>
      </div>
      <div className="relative flex items-center mb-4">
        <input
          className="w-full text-left border-white/10 focus:border-cyan-500 bg-white/5 hover:bg-white/10 focus:bg-white/5 rounded text-base p-3 pr-16"
          type="text"
          inputMode="decimal"
          value={text}
          onChange={handleAmountChange}
          placeholder={t(`${ns}.enterAmount`)}
        />
        <span
          className="absolute right-0 p-3 flex items-center text-teal-500 cursor-pointer"
          onClick={() => setText(ccc.fixedPointToString(convertible))}
        >
          {t("common.max")}
        </span>
      </div>
      <div className="border-t border-white/20 pt-4 space-y-2">
        <div className="flex justify-between">
          <span>{t(`${ns}.rate`)}</span>
          <Amount
            value={`1 ${inUnit} ≈ ${rate.ok ? ccc.fixedPointToString(rate.convertedAmount) : "-"}`}
            unit={outUnit}
          />
        </div>
        <div className="flex justify-between">
          <span>{t(`${ns}.receive`)}</span>
          <Amount
            value={`≈${ccc.fixedPointToString(quote.ok ? quote.convertedAmount : BigInt(0))}`}
            unit={outUnit}
          />
        </div>
      </div>
      {amount > BigInt(0) && (built || preview.isError) && (
        <div className="rounded border border-yellow-500 p-4 bg-yellow-500/[.12] mt-4">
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
        // Converting zero would only collect; the Collect button owns that.
        disabled={isBusy || amount === BigInt(0) || built?.ok === false}
      >
        {buttonText}
      </button>
    </>
  );
};

export default IckbConvert;
