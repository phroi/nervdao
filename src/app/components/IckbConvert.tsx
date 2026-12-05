import React, { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { Info } from "lucide-react";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import { useTranslation } from "react-i18next";
import { formatBalance, sanitizeNumericInput } from "@/utils/stringUtils";
import { directionIcons, formatTime, readyIn } from "@/cores/ickb";
import { failureLabel, useConversionPreview, useIckbTransaction } from "@/context/IckbTransactionProvider";
import { ButtonLoadingContent } from "./ButtonLoadingContent";
import { Amount } from "./Amount";
import { IckbRateChart } from "./IckbRateChart";

// The preview completes a real transaction, so it follows the amount only once typing settles.
const PREVIEW_SETTLE_MS = 300;

const directions = ["ckb-to-ickb", "ickb-to-ckb"] as const;

/**
 * The direction tabs and the form behind them, one for both directions as the iCKB DApp's:
 * switching keeps the typed amount and changes only its unit.
 */
const IckbConvert: React.FC<{ state: ickb.State }> = ({ state: live }) => {
  const [direction, setDirection] = useState<ickb.ConversionDirection>("ckb-to-ickb");
  const { t, i18n } = useTranslation();
  const { convert } = useIckbTransaction();
  const [text, setText] = useState("");
  const [clearing, setClearing] = useState(false);
  const [settledText, setSettledText] = useState("");
  useEffect(() => {
    const handler = setTimeout(() => setSettledText(text), PREVIEW_SETTLE_MS);
    return () => clearTimeout(handler);
  }, [text]);
  const amount = ccc.fixedPointFrom(text);
  const settled = ccc.fixedPointFrom(settledText);
  const preview = useConversionPreview(live, direction, settled);
  const { frozen, frozenLabel } = preview;
  // A build for an amount still being typed describes another conversion.
  const isCurrent = amount > ccc.Zero && settled === amount;
  const shown = isCurrent ? preview.shown : undefined;
  // Every figure on the card comes from the state its build came from, so they all describe
  // what Request signs; without a build, from the newest state.
  const state = shown?.state ?? live;
  const built = shown?.built;
  const previewFailed = isCurrent && preview.isError;

  const isCkb = direction === "ckb-to-ickb";
  const [inUnit, outUnit] = isCkb ? ["CKB", "iCKB"] : ["iCKB", "CKB"];
  const [native, collectable] = isCkb
    ? [state.ckbNative, state.ckbCollectable]
    : [state.ickbNative, state.ickbCollectable];
  // MAX and its clamp follow the newest state: a new amount gets a new build anyway.
  const convertible = isCkb ? live.ckbConvertible : live.ickbConvertible;
  // Quotes at the SDK's default order fee; zero is unrepresentable and quotes nothing.
  const rate = ickb.quoteConversion(state.exchangeRatio, direction, ccc.One);
  const quote = ickb.quoteConversion(state.exchangeRatio, direction, amount);

  // An amount past MAX clamps to it, typed or kept across a switch of direction. Not when MAX
  // is zero: every amount would clamp to "0" with no reason why, while the build's own reason
  // (more than you have, or not enough spare CKB for the cells and the fee) reaches the button.
  const clamp = (value: string, max = convertible) =>
    max > ccc.Zero && ccc.fixedPointFrom(value) > max ? ccc.fixedPointToString(max) : value;
  const select = (tab: ickb.ConversionDirection) => {
    setDirection(tab);
    setText(clamp(text, tab === "ckb-to-ickb" ? live.ckbConvertible : live.ickbConvertible));
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(clamp(sanitizeNumericInput(e.target.value)));
  };

  // The amount clears only once the conversion went through: it stays for another try, with the
  // same build after a declined signature and rebuilt from the fresh state after an expiry. It
  // clears as the card unfreezes, so until then the card still shows the conversion that was sent.
  const handleSubmit = async () => {
    if (built?.ok && (await convert(built))) {
      setClearing(true);
    }
  };
  if (clearing && !frozen) {
    setClearing(false);
    setText("");
  }

  const buttonText = (() => {
    if (frozen) {
      return (
        <ButtonLoadingContent>{t(frozenLabel)}</ButtonLoadingContent>
      );
    }
    // Tested on the amount the button is disabled by, so "0", "0." or a MAX of nothing say it too.
    if (amount === ccc.Zero) {
      return t("ickbRequest.enterAmount");
    }
    // A build that cannot go ahead says why on the button it disables, so no line is reserved:
    // a planning outcome, or a preview that threw (the next state read rebuilds it).
    if (built?.ok === false) {
      // iCKB within the balance fails only past MAX, which a refresh can lower under the amount:
      // the share one transaction can convert binds, not what the user has.
      return built.reason === "insufficient-ickb" && amount <= state.ickbNative + state.ickbCollectable
        ? t("ickbTxInfo.tooBigForOne")
        : failureLabel(t, built, direction);
    }
    if (previewFailed) {
      return t("ickbTxInfo.previewUnavailable");
    }
    // Only a build on screen is signed, so the button waits for it.
    if (!built) {
      return <ButtonLoadingContent>{t("ickbTxInfo.previewLoading")}</ButtonLoadingContent>;
    }
    const request = t("ickbRequest.request");
    // Every request also collects what is ready; the button says so in the two phases' words.
    return state.hasCollectable ? `${request} + ${t("ickbActiveOrders.extract")}` : request;
  })();

  return (
    <>
      {/* A segmented control: the selected tab is a raised primary button (NervDAO's
          btn-gradient, with the cyan glow its header buttons show on hover) on a
          darker inset track; the other tab answers hover as those header buttons do. */}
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
              // Frozen while a conversion is in flight, as the iCKB DApp's switch, and until
              // the state after it is in: the amount and figures on screen stay the ones sent.
              disabled={frozen}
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
          // Read-only while frozen, so the amount on screen is the one sent.
          readOnly={frozen}
          // "0", as the iCKB DApp's: the empty button already says "Enter an amount".
          placeholder="0"
        />
        {/* The amount's unit, the spent asset's, beside MAX, so the tab's direction shows in the
            field. On a phone it is smaller and closer to MAX; a longer amount scrolls in the field.
            Unit, placeholder and inert MAX in gray-300, MAX in teal-400: a shade lighter than
            NervDAO's, which fell under AA on the field's tint (MAX under its hover tint). */}
        <span className="absolute right-0 p-3 flex items-baseline gap-2 sm:gap-3">
          <span className="text-sm sm:text-base text-gray-300">{inUnit}</span>
          {/* Gray and inert while frozen, when it does nothing; gone when MAX
              is zero, as the iCKB DApp's, since it would only fill "0". */}
          {convertible > ccc.Zero && (
            <span
              className={frozen ? "text-gray-300" : "text-teal-400 cursor-pointer"}
              onClick={() => !frozen && setText(ccc.fixedPointToString(convertible))}
            >
              {t("common.max")}
            </span>
          )}
        </span>
      </div>
      {/* What this tab spends, right under the field and its MAX: the wallet balance and what the
          request also collects, which is why MAX can exceed the wallet. MAX also keeps back the
          order's cell and fee, so it is not their exact sum. Both rows always show, 0.00 when
          nothing is ready, so the form keeps one shape and nothing moves when a conversion
          becomes ready. Rows at the preview's size and in its number and unit columns, both
          gray: this is the spent asset's part, not the Collect card's figure, and the badges,
          the Collect button, the nav dot and "+ Collect" already say when some is ready. */}
      <div className="mb-4 space-y-1">
        <div className="flex justify-between">
          <span className="text-gray-400">{t("ickbForm.inWallet")}</span>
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
        {/* The preview continues the Rate rows, as the iCKB DApp lists its Fee and Ready: every
            row always there, with "..." until a build for this amount exists, so the button never
            moves. Via says how this request converts, in a word or three, and the button
            says when it also collects; Request's info explains both.
            Fee is the conversion fee plus the network fee, exact: the network part is a fraction
            of a cent that two decimals would hide. Its info icon splits the two, as the page's
            other info icons explain their titles. The cell space, the CKB the conversion's cells hold
            beyond the amount, is not shown as a row, since it comes back when collected: the Fee
            tooltip lists it. */}
        <div className="flex justify-between">
          <span className="flex items-center">
            {t("ickbTxInfo.fee")}
            <Info size={16} className="ml-1 cursor-pointer" data-tooltip-id="fee-tooltip" />
          </span>
          {/* Capped at the screen, as a safety net for long amounts on a phone. */}
          <Tooltip
            id="fee-tooltip"
            place="bottom-start"
            {...tooltipLook}
            // react-tooltip's own CSS is unlayered, so the phone padding needs the important mark.
            className="max-sm:px-3!"
            style={{ ...tooltipLook.style, maxWidth: "calc(100vw - 16px)" }}
          >
            {/* Labels and amounts never wrap; a size smaller on a phone. The cell-space note has a third column from sm, so
                the three amounts end on one edge; on a phone it goes under its amount. */}
            <div className="grid grid-cols-[auto_auto] sm:grid-cols-[auto_auto_auto] gap-x-2 sm:gap-x-4 gap-y-1 text-sm sm:text-base tabular-nums whitespace-nowrap">
              <span>{t("ickbTxInfo.networkFee")}</span>
              <span className="text-right">
                {built?.ok ? `${ccc.fixedPointToString(built.plannedFee)} CKB` : "..."}
              </span>
              <span className="hidden sm:block" />
              <span>{t("ickbTxInfo.conversionFee")}</span>
              <span className="text-right">
                {built?.ok ? `${ccc.fixedPointToString(built.conversionFee)} CKB` : "..."}
              </span>
              <span className="hidden sm:block" />
              {/* Not part of the fee: CKB the conversion's cells hold, back when collected. */}
              {built?.ok && built.cellSpace > ccc.Zero && (
                <>
                  <span>{t("ickbTxInfo.cellSpace")}</span>
                  <span className="text-right">
                    {ccc.fixedPointToString(built.cellSpace)} CKB
                  </span>
                  <span className="col-start-2 sm:col-start-auto -mt-1 sm:mt-0 text-right sm:text-left text-gray-400 whitespace-normal sm:whitespace-nowrap">
                    {t("ickbTxInfo.cellSpaceNote")}
                  </span>
                </>
              )}
            </div>
          </Tooltip>
          {/* Until a build exists Fee shows a bare "..." as Ready does, its unit appearing with
              the figure. */}
          <Amount
            value={built?.ok ? ccc.fixedPointToString(built.conversionFee + built.plannedFee) : "..."}
            unit={built?.ok ? "CKB" : ""}
          />
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.via")}</span>
          {/* How this request converts, which Ready depends on, in one or three words; Request's
              info gives the full phrases. */}
          {built?.ok ? (
            <span>{t(`ickbTxInfo.via-${built.conversionKind}`)}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.ready")}</span>
          {/* Its "..." stands where the other rows' "..." do, in the number column. */}
          {built?.ok ? (
            <span title={formatTime(built.estimatedMaturity)}>{readyIn(built.estimatedMaturity, i18n.language)}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
      </div>
      <button
        onClick={handleSubmit}
        className="mt-4 flex h-12 w-full items-center justify-center px-4 text-center leading-tight rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
        // Only a build on screen is signed. No amount has none: converting zero would only
        // collect, which the Collect button owns.
        disabled={frozen || !built?.ok}
      >
        {buttonText}
      </button>
      {/* What the typed amount was worth over time, why iCKB is worth holding. It ends phase 1,
          after the button as in the iCKB DApp: between the preview and the button it would push
          the action below the fold. Inside the card rather than a card of its own, so on a phone
          nothing unnumbered sits between "1 Request" and "2 Collect". */}
      <div className="mt-6 border-t border-white/20 pt-4">
        <IckbRateChart direction={direction} amount={amount} />
      </div>
    </>
  );
};

export default IckbConvert;
