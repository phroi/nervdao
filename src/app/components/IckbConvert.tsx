import React, { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { Info, Wallet } from "lucide-react";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import { useTranslation } from "react-i18next";
import { groupDigits, sanitizeNumericInput } from "@/utils/stringUtils";
import { caretAfter, exactText, figureText, twoDecimals } from "@/cores/ickbFigures";
import { directionUnits, formatTime, readyIn } from "@/cores/ickb";
import { failureLabel, useConversionPreview, useConvert } from "@/hooks/IckbTransaction";
import { ButtonLoadingContent } from "./ButtonLoadingContent";
import { Amount } from "./Amount";
import { IckbRateChart } from "./IckbRateChart";
import { IckbDirection, IckbUnit } from "./IckbUnit";

// The preview completes a real transaction, so it follows the amount only once typing settles.
const PREVIEW_SETTLE_MS = 300;

const directions = ["ckb-to-ickb", "ickb-to-ckb"] as const;

// At most 11 whole digits, past any real amount (CKB's whole supply is tens of billions), so a
// pasted run of digits can't push the headline out of its card. A 12th whole digit is dropped.
const keptText = (raw: string) => sanitizeNumericInput(raw).replace(/^(\d{11})\d+/, "$1");

// An amount cut to the two decimals shown, so Available is exactly the sum of the two parts its
// tooltip shows, each cut the same way, and never above what is held.
const floorCents = (shannons: bigint) => shannons - (shannons % BigInt(1_000_000));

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
  // MAX follows the newest state: a new amount gets a new build anyway.
  const convertible = isCkb ? live.ckbConvertible : live.ickbConvertible;
  // Quotes at the SDK's default order fee; zero is unrepresentable and quotes nothing.
  const quote = ickb.quoteConversion(state.exchangeRatio, direction, amount);

  // The field shows the digits grouped, as the iCKB DApp's; the raw text never holds the commas.
  // A character appearing or vanishing mid-string would throw the caret to the end, so once the
  // synchronous re-render has set the grouped value, the caret goes back after as many kept
  // characters as it followed: a dropped letter leaves it where it was. A microtask runs before
  // paint.
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { target } = e;
    const { value, selectionStart } = target;
    const count = keptText(value.slice(0, selectionStart ?? value.length)).length;
    setText(keptText(value));
    queueMicrotask(() => {
      const position = caretAfter(target.value, count);
      target.setSelectionRange(position, position);
    });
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
          hover glow, on a darker track; the other answers hover as those buttons do. A size down
          under 360px, where the Chinese labels with both icons overflowed the card. */}
      <div role="tablist" className="flex gap-1 p-1 mb-4 font-play bg-gray-900 border border-white/10 rounded-lg">
        {directions.map((tab) => {
          const isSelected = tab === direction;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={locked}
              className={`basis-1/2 h-12 flex items-center justify-center text-sm max-[359px]:text-xs sm:text-base rounded-md transition duration-200 ${isSelected
                ? "bg-btn-gradient text-gray-800 font-bold shadow-[0_0_8px_0_rgba(71,255,246,0.4)]"
                : "text-gray-400 enabled:hover:text-white enabled:hover:bg-white/10 disabled:opacity-50"}`}
              onClick={() => setDirection(tab)}
            >
              <IckbDirection direction={tab} />
            </button>
          );
        })}
      </div>
      {/* What this tab can spend, the wallet plus what the request also collects, which is why
          MAX can exceed the wallet. One figure, since Collect's headline already shows the
          collectable part, and no word: "Available" is what Transfer calls a smaller amount, and
          the shared words keep it off both parts. A wallet icon labels it instead, right over
          the field's unit and MAX, where a balance is looked for, and carries the nav's dot
          while part of the figure is still to collect; its unit has its icon, as every figure
          of the page. A screen reader hears the two parts' names; the tooltip splits the figure
          and says why both count, built as the Fee row's. Always there, in both tabs, so
          nothing moves when a conversion becomes ready. */}
      <div className="mb-2 flex items-center justify-end gap-1.5">
        <span className="relative flex text-gray-400">
          <Wallet aria-hidden size={18} />
          {collectable > ccc.Zero && (
            <span aria-hidden className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-cyan-500 ring-2 ring-gray-800" />
          )}
        </span>
        <span className="sr-only">
          {t("ickbForm.inWallet")} + {t("ickbOrderItem.all")}
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {figureText(floorCents(native) + floorCents(collectable))} <IckbUnit unit={inUnit} />
        </span>
        <Info size={16} className="cursor-pointer text-gray-400" data-tooltip-id="available-tooltip" />
        <Tooltip
          id="available-tooltip"
          place="bottom-end"
          {...tooltipLook}
          className="max-sm:[&>.react-tooltip-content-wrapper]:px-3!"
          style={{ ...tooltipLook.style, maxWidth: "calc(100vw - 16px)" }}
        >
          {/* The two amounts end on one edge; the sentences wrap within max-w-xs. */}
          <div className="grid max-w-xs grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm sm:text-base tabular-nums text-white">
            <span>{t("ickbForm.inWallet")}</span>
            <span className="text-right whitespace-nowrap">{figureText(native)} {inUnit}</span>
            {/* CKB only: the SDK's ckbNative counts the capacity of the wallet's iCKB cells, so
                it reads above Transfer's Available CKB, which counts plain cells only. */}
            {isCkb && <span className="col-span-2 -mt-1 text-gray-400">{t("ickbForm.inWalletCkbInfo")}</span>}
            <span>{t("ickbOrderItem.all")}</span>
            <span className="text-right whitespace-nowrap">{figureText(collectable)} {inUnit}</span>
            <span className="col-span-2 mt-1">{t("ickbForm.availableInfo")}</span>
          </div>
        </Tooltip>
      </div>
      {/* The field is this row, not the input: the unit and MAX sit beside the input, whatever
          their width (MAX is four characters in Chinese), so a long amount scrolls inside it
          rather than under them. The row takes the border and tints globals.css gives every
          input, hover over focus for the border and focus over hover for the tint, and the
          input loses its own, which needs the important mark against those unlayered rules. */}
      <div className="flex items-center rounded border border-transparent bg-white/5 focus-within:border-[color:var(--border-focus)] hover:border-[color:var(--border-hover)] hover:not-focus-within:bg-white/10">
        <input
          className="min-w-0 flex-1 border-0! bg-transparent p-3 pr-0 text-left text-base placeholder:text-gray-300"
          type="text"
          inputMode="decimal"
          value={groupDigits(text)}
          onChange={handleAmountChange}
          readOnly={locked}
          // "0", as the iCKB DApp's: the empty button already says "Enter an amount".
          placeholder="0"
        />
        {/* The spent unit beside MAX, so the field shows the direction. gray-300 and teal-400, a
            shade lighter than NervDAO's, which fell under AA on the field's tints. */}
        <span className="flex shrink-0 items-baseline gap-2 p-3 sm:gap-3">
          <IckbUnit unit={inUnit} className="text-sm sm:text-base text-gray-300" />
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
      {/* The outcome, between the field that sets it and the button that requests it: centred as
          the amount of NervDAO's DAO modals, under its label. pt-4 pb-3 look equal, since the
          figure's line leaves more under its baseline than the label's over its caps. Dimmed
          while there is no amount, as a placeholder. A size down under 390px, where a seven-digit
          figure wrapped, and as Collect's headline, which cannot wrap. */}
      <p className="pt-4 pb-3 text-center">
        <span className="block text-gray-400">{t("ickbRequest.receive")}</span>
        <span className={`block text-3xl max-[389px]:text-2xl font-bold font-play tabular-nums ${amount === ccc.Zero ? "text-gray-500" : ""}`}>
          ≈{twoDecimals(quote.ok ? quote.convertedAmount : ccc.Zero)} <IckbUnit unit={outUnit} />
        </span>
      </p>
      <button
        onClick={handleSubmit}
        className="flex h-12 w-full items-center justify-center px-4 text-center leading-tight rounded-lg bg-btn-gradient font-bold text-body-2 text-gray-800 transition duration-200 hover:bg-btn-gradient-hover disabled:opacity-50 disabled:hover:bg-btn-gradient"
        // No amount has no build: converting zero would only collect, which Collect owns.
        disabled={locked || !conversion}
      >
        {buttonText}
      </button>
      {/* Right after the button, so the action stays above the fold on a phone too: the chart
          shows how the figure above came about, and the request's own terms close the card. */}
      <div className="mt-6">
        <IckbRateChart
          direction={direction}
          amount={amount}
        />
      </div>
      <div className="mt-3 border-t border-white/20 pt-3 space-y-2">
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.ready")}</span>
          {conversion ? (
            <span title={formatTime(conversion.readyAt)}>{readyIn(conversion.readyAt, i18n.language) ?? t("ickbOrderItem.anyMoment")}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
        <div className="flex justify-between">
          <span>{t("ickbTxInfo.via")}</span>
          {conversion ? (
            <span>{t(`ickbTxInfo.via-${conversion.conversionKind}`)}</span>
          ) : (
            <Amount value="..." unit="" />
          )}
        </div>
        {/* Every row is always there, "..." until this amount's build exists, so the card never
            jumps. Fee is exact, since two decimals would hide the network part; its tooltip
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
                    {value === undefined ? "..." : `${exactText(value)} CKB`}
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
            value={conversion ? exactText(conversion.conversionFee + conversion.networkFee) : "..."}
            unit={conversion ? "CKB" : ""}
          />
        </div>
      </div>
    </>
  );
};

export default IckbConvert;
