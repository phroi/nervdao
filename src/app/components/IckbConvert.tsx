import React, { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { Info } from "lucide-react";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import { useTranslation } from "react-i18next";
import { formatBalance, sanitizeNumericInput } from "@/utils/stringUtils";
import { directionIcons, directionUnits, formatTime, readyIn } from "@/cores/ickb";
import { failureLabel, useConversionPreview, useConvert } from "@/hooks/IckbTransaction";
import { ButtonLoadingContent } from "./ButtonLoadingContent";
import { Amount } from "./Amount";
import { IckbRateChart } from "./IckbRateChart";

// The preview completes a real transaction, so it follows the amount only once typing settles.
const PREVIEW_SETTLE_MS = 300;

const directions = ["ckb-to-ickb", "ickb-to-ckb"] as const;

/** The direction tabs over one form, as the iCKB DApp's: a switch keeps the typed amount. */
const IckbConvert: React.FC<{ state: ickb.State }> = ({ state: live }) => {
  const [direction, setDirection] = useState<ickb.ConversionDirection>("ckb-to-ickb");
  const { t, i18n } = useTranslation();
  const convert = useConvert();
  const [text, setText] = useState("");
  const [settledText, setSettledText] = useState("");
  useEffect(() => {
    const handler = setTimeout(() => setSettledText(text), PREVIEW_SETTLE_MS);
    return () => clearTimeout(handler);
  }, [text]);
  const amount = ccc.fixedPointFrom(text);
  const settled = ccc.fixedPointFrom(settledText);
  const preview = useConversionPreview(live, direction, settled);
  const { locked, lockedLabel } = preview;
  // A build for an amount still being typed describes another conversion.
  const isCurrent = amount > ccc.Zero && settled === amount;
  const shown = isCurrent ? preview.shown : undefined;
  // Every figure on the card comes from the state its build came from, so they all describe
  // what Request signs; without a build, from the newest state.
  const state = shown?.state ?? live;
  const built = shown?.built;
  // A Request has an amount, so its build is a conversion, never a collection.
  const conversion = built?.ok && built.conversionKind !== "collect-only" ? built : undefined;

  const isCkb = direction === "ckb-to-ickb";
  const [inUnit, outUnit] = directionUnits[direction];
  const [native, collectable] = isCkb
    ? [state.ckbNative, state.ckbCollectable]
    : [state.ickbNative, state.ickbCollectable];
  // MAX and its clamp follow the newest state: a new amount gets a new build anyway.
  const convertibleOf = (tab: ickb.ConversionDirection) =>
    tab === "ckb-to-ickb" ? live.ckbConvertible : live.ickbConvertible;
  const convertible = convertibleOf(direction);
  // Quotes at the SDK's default order fee; zero is unrepresentable and quotes nothing.
  const rate = ickb.quoteConversion(state.exchangeRatio, direction, ccc.One);
  const quote = ickb.quoteConversion(state.exchangeRatio, direction, amount);

  // An amount past MAX clamps to it, typed or kept across a switch. Not when MAX is zero: it would
  // clamp to "0" unexplained, while the build's own reason reaches the button.
  const clamp = (value: string, max: ccc.FixedPoint) =>
    max > ccc.Zero && ccc.fixedPointFrom(value) > max ? ccc.fixedPointToString(max) : value;
  const select = (tab: ickb.ConversionDirection) => {
    setDirection(tab);
    setText(clamp(text, convertibleOf(tab)));
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(clamp(sanitizeNumericInput(e.target.value), convertible));
  };

  // Cleared only once it went through, so a failed send can be retried; the settled amount too,
  // so the fresh read never rebuilds the sent amount for nothing.
  const handleSubmit = async () => {
    if (conversion && (await convert(conversion))) {
      setText("");
      setSettledText("");
    }
  };

  const buttonText = (() => {
    if (locked) {
      return (
        <ButtonLoadingContent>{t(lockedLabel)}</ButtonLoadingContent>
      );
    }
    // Tested on the amount the button is disabled by, so "0", "0." or a MAX of nothing say it too.
    if (amount === ccc.Zero) {
      return t("ickbRequest.enterAmount");
    }
    const request = t("ickbRequest.request");
    // A build that cannot go ahead says why on the button it disables, so no line is reserved.
    // Every request also collects what is ready; the button says so in the two phases' words.
    return (
      failureLabel(t, shown, direction) ??
      (state.hasCollectable ? `${request} + ${t("ickbActiveOrders.collect")}` : request)
    );
  })();

  return (
    <>
      {/* A segmented control: the selected tab as NervDAO's raised header buttons with their
          hover glow, on a darker track; the other answers hover as those buttons do. */}
      <div role="tablist" className="flex gap-1 p-1 mb-6 font-play bg-gray-900 border border-white/10 rounded-lg">
        {directions.map((tab) => {
          const Icon = directionIcons[tab];
          const isSelected = tab === direction;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={locked}
              className={`basis-1/2 h-12 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base rounded-md transition duration-200 ${isSelected
                ? "bg-btn-gradient text-gray-800 font-bold shadow-[0_0_8px_0_rgba(71,255,246,0.4)]"
                : "text-gray-400 enabled:hover:text-white enabled:hover:bg-white/10 disabled:opacity-50"}`}
              onClick={() => select(tab)}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              {t(`ickbDirection.${tab}`)}
            </button>
          );
        })}
      </div>
      <div className="relative flex items-center mb-2">
        <input
          className="w-full text-left border-white/10 focus:border-cyan-500 bg-white/5 hover:bg-white/10 focus:bg-white/5 rounded text-base p-3 pr-24 sm:pr-28 placeholder:text-gray-300"
          type="text"
          inputMode="decimal"
          value={text}
          onChange={handleAmountChange}
          readOnly={locked}
          // "0", as the iCKB DApp's: the empty button already says "Enter an amount".
          placeholder="0"
        />
        {/* The spent unit beside MAX, so the field shows the direction. gray-300 and teal-400, a
            shade lighter than NervDAO's, which fell under AA on the field's tints. */}
        <span className="absolute right-0 p-3 flex items-baseline gap-2 sm:gap-3">
          <span className="text-sm sm:text-base text-gray-300">{inUnit}</span>
          {/* Gone when MAX is zero, as the iCKB DApp's, since it would only fill "0". */}
          {convertible > ccc.Zero && (
            <span
              className={locked ? "text-gray-300" : "text-teal-400 cursor-pointer"}
              onClick={() => !locked && setText(ccc.fixedPointToString(convertible))}
            >
              {t("common.max")}
            </span>
          )}
        </span>
      </div>
      {/* What this tab spends: the wallet and what the request also collects, so MAX can exceed
          the wallet. Both rows always show, so nothing moves when a conversion becomes ready;
          gray, since the badges, the nav dot and "+ Collect" already flag that. */}
      <div className="mb-4 space-y-1">
        <div className="flex justify-between">
          <span className="flex items-center text-gray-400">
            {t("ickbForm.inWallet")}
            {/* CKB only: the SDK's ckbNative counts the capacity of the wallet's iCKB cells, so
                it reads above Transfer's Available CKB, which counts plain cells only. Built as
                the Fee row's tooltip, so the two icons in this block look and open alike. */}
            {isCkb && (
              <>
                <Info size={16} className="ml-1 cursor-pointer" data-tooltip-id="in-wallet-tooltip" />
                <Tooltip
                  id="in-wallet-tooltip"
                  place="bottom-start"
                  {...tooltipLook}
                  className="max-sm:[&>.react-tooltip-content-wrapper]:px-3!"
                  style={{ ...tooltipLook.style, maxWidth: "calc(100vw - 16px)" }}
                >
                  <p className="text-sm sm:text-base">{t("ickbForm.inWalletCkbInfo")}</p>
                </Tooltip>
              </>
            )}
          </span>
          <Amount value={formatBalance(ccc.fixedPointToString(native))} unit={inUnit} />
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">{t("ickbOrderItem.all")}</span>
          <Amount value={formatBalance(ccc.fixedPointToString(collectable))} unit={inUnit} />
        </div>
      </div>
      <div className="border-t border-white/20 pt-4 space-y-2">
        <div className="flex justify-between">
          <span>{t("ickbRequest.rate")}</span>
          <Amount
            // Two decimals, as the iCKB DApp's rate and the terminology's "1 CKB ≈ 0.83 iCKB".
            value={`1 ${inUnit} ≈ ${rate.ok ? formatBalance(ccc.fixedPointToString(rate.convertedAmount)) : "-"}`}
            unit={outUnit}
          />
        </div>
        <div className="flex justify-between">
          <span>{t("ickbRequest.receive")}</span>
          <Amount
            value={`≈${formatBalance(ccc.fixedPointToString(quote.ok ? quote.convertedAmount : ccc.Zero))}`}
            unit={outUnit}
          />
        </div>
        {/* Every row is always there, "..." until this amount's build exists, so the button never
            moves. Fee is exact, since two decimals would hide the network part; its tooltip
            splits it and adds the cell space, no row since it comes back when collected. */}
        <div className="flex justify-between">
          <span className="flex items-center">
            {t("ickbTxInfo.fee")}
            <Info size={16} className="ml-1 cursor-pointer" data-tooltip-id="fee-tooltip" />
          </span>
          <Tooltip
            id="fee-tooltip"
            place="bottom-start"
            {...tooltipLook}
            // react-tooltip 6 pads its content wrapper, not the tooltip, and its CSS is unlayered,
            // so the phone padding targets the wrapper and needs the important mark.
            className="max-sm:[&>.react-tooltip-content-wrapper]:px-3!"
            // Capped at the screen, for long amounts on a phone.
            style={{ ...tooltipLook.style, maxWidth: "calc(100vw - 16px)" }}
          >
            {/* The cell-space note takes a third column from sm, so the amounts end on one edge;
                on a phone it goes under its amount. */}
            <div className="grid grid-cols-[auto_auto] sm:grid-cols-[auto_auto_auto] gap-x-2 sm:gap-x-4 gap-y-1 text-sm sm:text-base tabular-nums whitespace-nowrap">
              {([
                ["networkFee", conversion?.networkFee],
                ["conversionFee", conversion?.conversionFee],
                ["cellSpace", conversion?.cellSpace],
              ] as const).map(([label, value], i) => (
                <React.Fragment key={label}>
                  {i > 0 && <span className="hidden sm:block" />}
                  <span>{t(`ickbTxInfo.${label}`)}</span>
                  <span className="text-right">
                    {value === undefined ? "..." : `${ccc.fixedPointToString(value)} CKB`}
                  </span>
                </React.Fragment>
              ))}
              {conversion && (
                <span className="col-start-2 sm:col-start-auto -mt-1 sm:mt-0 text-right sm:text-left text-gray-400 whitespace-normal sm:whitespace-nowrap">
                  {t("ickbTxInfo.cellSpaceNote")}
                </span>
              )}
            </div>
          </Tooltip>
          <Amount
            value={conversion ? ccc.fixedPointToString(conversion.conversionFee + conversion.networkFee) : "..."}
            unit={conversion ? "CKB" : ""}
          />
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.via")}</span>
          {conversion ? (
            <span>{t(`ickbTxInfo.via-${conversion.conversionKind}`)}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.ready")}</span>
          {conversion ? (
            <span title={formatTime(conversion.readyAt)}>{readyIn(conversion.readyAt, i18n.language) ?? t("ickbOrderItem.anyMoment")}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
      </div>
      <button
        onClick={handleSubmit}
        className="mt-4 flex h-12 w-full items-center justify-center px-4 text-center leading-tight rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
        // No amount has no build: converting zero would only collect, which Collect owns.
        disabled={locked || !conversion}
      >
        {buttonText}
      </button>
      {/* After the button, as the iCKB DApp's, so the action stays above the fold; in the card,
          so nothing unnumbered sits between "1 Request" and "2 Collect" on a phone. */}
      <div className="mt-6 border-t border-white/20 pt-4">
        <IckbRateChart direction={direction} amount={amount} />
      </div>
    </>
  );
};

export default IckbConvert;
