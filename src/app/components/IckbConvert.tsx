import React, { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Info } from "lucide-react";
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
  const [native, collectable, converting] = isCkb
    ? [state.ckbNative, state.ckbCollectable, state.ckbConverting]
    : [state.ickbNative, state.ickbCollectable, state.ickbConverting];
  // As the iCKB DApp shows them: what the wallet holds, then what conversions still hold,
  // collectable when all of it returns with the next transaction, else converting.
  const held = collectable + converting;
  const isCollectable = collectable > BigInt(0) && converting === BigInt(0);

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
  const hasAmount = amount > BigInt(0);
  const settled = amountOf(settledText);
  // Quotes at the SDK's default order fee; zero is unrepresentable and quotes nothing.
  const rate = ickb.quoteConversion(state.exchangeRatio, direction, ONE);
  const quote = ickb.quoteConversion(state.exchangeRatio, direction, amount);

  const previewKey = [
    "ickbPreview",
    identityKey(signer),
    identityKey(state),
    direction,
    String(settled),
  ];
  const preview = useQuery({
    queryKey: previewKey,
    queryFn:
      signer && settled > BigInt(0)
        ? () =>
            ickb.buildConversionTransaction(signer, state, direction, settled)
        : skipToken,
    // A send builds again from a fresh read; meanwhile the preview stays as it was.
    enabled: !isBusy,
    retry: false,
    // Each 30 s state refetch is a new key: keep the last build on screen while it rebuilds,
    // but only for the same signer, direction and amount.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey.every(
        (part, i) => i === 2 || part === previewKey[i],
      )
        ? previous
        : undefined,
  });
  // A build for an amount still being typed describes another conversion.
  const isCurrent = hasAmount && settled === amount;
  const built = isCurrent ? preview.data : undefined;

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
        {/* The preview continues the Rate rows, as the iCKB DApp lists its Ready and Fee: every
            row always there, "..." until a build for this amount exists, and a two-line caption,
            so the button below never moves. */}
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.conversionFee")}</span>
          <Amount
            value={hasAmount && quote.ok ? `≤${ccc.fixedPointToString(quote.ckbFee)}` : "..."}
            unit="CKB"
          />
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.networkFee")}</span>
          <Amount
            value={built?.ok ? ccc.fixedPointToString(built.plannedFee) : "..."}
            unit="CKB"
          />
        </div>
        <div className="flex justify-between">
          <span className="flex items-center">
            {t("ickbTxInfo.cellSpace")}
            <Info
              size={16}
              className="ml-1 inline-block"
              data-tooltip-id="my-tooltip"
              data-tooltip-content={t("ickbTxInfo.cellSpaceTooltip")}
            />
          </span>
          <Amount
            value={built?.ok ? ccc.fixedPointToString(built.orderOccupiedCapacity) : "..."}
            unit="CKB"
          />
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.ready")}</span>
          {/* Its "..." stands where the other rows' "..." do, in the number column. */}
          {built?.ok ? (
            <span>{new Date(Number(built.estimatedMaturity)).toLocaleString()}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
        <div className="min-h-10 text-sm text-gray-400">
          {built?.ok ? (
            <>
              <p>
                {t(
                  built.conversionKind === "order"
                    ? "ickbTxInfo.order"
                    : "ickbTxInfo.directPlusOrder",
                )}
              </p>
              {state.hasCollectable && <p>{t("ickbTxInfo.collectsReady")}</p>}
            </>
          ) : built ? (
            <p className="text-red-300">{conversionFailureMessage(t, built, direction)}</p>
          ) : isCurrent && preview.isError ? (
            <p className="text-red-300">{t("ickbTx.unexpectedError")}</p>
          ) : undefined}
        </div>
      </div>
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
