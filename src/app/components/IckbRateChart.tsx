import React, { useId, useMemo } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";

// The plot's coordinate box; the SVG stretches it to the card's width, its stroke unscaled.
const W = 400;
const H = 120;

const ONE = ccc.fixedPointFrom(1);
const MAX_SHANNONS = (BigInt(1) << BigInt(64)) - BigInt(1);

/**
 * What the amount typed in this tab was worth in the other asset, from the chain's genesis to
 * now: iCKB's worth in CKB rising, or, inverted for CKB to iCKB, what CKB buys falling. The
 * curve is the SDK's modelled issuance curve (`worthCurve`, within 0.04% on mainnet), scaled by the
 * amount as the iCKB DApp's rate chart is (stack interface/src/chart/model.ts at 4988b7e8): at
 * least 1, the title and marks compact, three significant digits (four in zh-CN), so the
 * end value tells the magnitude "You'll receive" gives exactly. It is the header's APY shown
 * as a trend.
 */
export function IckbRateChart({
  direction,
  amount,
}: {
  direction: ickb.ConversionDirection;
  amount: bigint;
}) {
  const { t, i18n } = useTranslation();
  const { client } = ccc.useCcc();
  const gradientId = useId();
  const isCkb = direction === "ckb-to-ickb";
  const [inUnit, outUnit] = isCkb ? ["CKB", "iCKB"] : ["iCKB", "CKB"];
  const chain = client.addressPrefix === "ckb" ? "mainnet" : "testnet";

  const locale = i18n.language === "zh" ? "zh-CN" : "en-US";
  // The amount the curve is scaled by: what is typed, at least 1 so an empty field shows 1, and
  // at most a cell's u64 of shannons, as the DApp's clampShannons, so an amount typed past a
  // zero MAX (which does not clamp) cannot print marks wider than their column.
  const scale = Number(ccc.fixedPointToString(ccc.numMin(ccc.numMax(amount, ONE), MAX_SHANNONS)));

  const view = useMemo(() => {
    const samples = ickb
      .worthCurve(chain)
      .map(({ time, ckbPerIckb }) => ({ x: time.getTime(), y: isCkb ? 1 / ckbPerIckb : ckbPerIckb }));
    const xs = samples.map((s) => s.x);
    const ys = samples.map((s) => s.y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const px = (x: number) => ((x - minX) / (maxX - minX)) * W;
    const py = (y: number) => H - ((y - minY) / (maxY - minY)) * H;
    const line = samples.map((s) => `${px(s.x)},${py(s.y)}`).join(" ");
    // The marks share one number of decimals, so right-aligned they line up digit by digit.
    // Three significant digits as the DApp; four in zh-CN, which groups by 万 and so prints
    // 1,000 to 9,999 without a suffix: three would show 2345 as a plain, silently rounded 2350.
    const compact = new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumSignificantDigits: locale === "zh-CN" ? 4 : 3,
      maximumFractionDigits: 2,
      roundingPriority: "lessPrecision",
    });
    const ratios = [maxY, (minY + maxY) / 2, minY];
    const places = Math.max(
      ...ratios.map(
        (r) => compact.formatToParts(r * scale).find(({ type }) => type === "fraction")?.value.length ?? 0,
      ),
    );
    const tick = new Intl.NumberFormat(locale, {
      notation: "compact",
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    });
    const marks = ratios.map((r) => tick.format(r * scale));
    const amountText = compact.format(scale);
    const years = [minX, (minX + maxX) / 2, maxX].map((x) => new Date(x).getUTCFullYear());
    const tip = samples[samples.length - 1];
    return { line, area: `0,${H} ${line} ${W},${H}`, marks, years, tipTop: py(tip.y) / H, amountText };
  }, [chain, isCkb, scale, locale]);

  return (
    <figure>
      {/* A section of the Request card: a step below the card's heading. Its unit and every mark
          are the page's secondary size, text-sm, text-base from sm as the iCKB DApp's chart, in
          gray-300 so they read on the card's gray-800. */}
      <figcaption className="mb-4 flex items-baseline justify-between gap-4">
        <h4 className="text-lg font-play font-bold">{t("ickbChart.title", { amount: view.amountText, unit: inUnit })}</h4>
        <span className="text-sm sm:text-base text-gray-300">{t("ickbChart.inUnit", { unit: outUnit })}</span>
      </figcaption>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4">
        {/* The plot stretches; its marks and dot are HTML, so text and the dot never stretch. */}
        <div className="relative h-28">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            aria-hidden
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#47fff6" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#47fff6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((f) => (
              <line
                key={f}
                x1="0"
                x2={W}
                y1={f * H}
                y2={f * H}
                vectorEffect="non-scaling-stroke"
                className="stroke-white/10"
              />
            ))}
            <polygon points={view.area} fill={`url(#${gradientId})`} />
            <polyline
              points={view.line}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-cyan-400"
            />
          </svg>
          <span
            aria-hidden
            className="absolute right-0 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 ring-2 ring-gray-800"
            style={{ top: `${view.tipTop * 100}%` }}
          />
        </div>
        <div className="relative h-28 w-14 sm:w-16 whitespace-nowrap text-sm sm:text-base text-gray-300 tabular-nums">
          {view.marks.map((m, i) => (
            <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
              {m}
            </span>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-sm sm:text-base text-gray-300">
          {view.years.map((y, i) => (
            <span key={i}>{y}</span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-gray-400">{t(isCkb ? "ickbChart.captionCkb" : "ickbChart.captionIckb")}</p>
    </figure>
  );
}
