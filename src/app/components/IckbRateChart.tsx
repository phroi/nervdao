import React, { useId, useMemo } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { useTranslation } from "react-i18next";

// The plot's coordinate box; the SVG stretches it to the card's width, its stroke unscaled.
const W = 400;
const H = 120;

/**
 * What one unit of the asset this tab spends was worth in the other, from the chain's genesis to
 * now: iCKB's worth in CKB rising, or, inverted for CKB to iCKB, what 1 CKB buys falling. The
 * curve is the SDK's display-only issuance approximation (`ickbWorthHistory`), drawn as the iCKB
 * DApp's rate chart is: three value marks, three years, a dot at today. It is the APY row's
 * figure shown as a trend.
 */
export function IckbRateChart({ direction }: { direction: ickb.ConversionDirection }) {
  const { t } = useTranslation();
  const { client } = ccc.useCcc();
  const gradientId = useId();
  const isCkb = direction === "ckb-to-ickb";
  const [inUnit, outUnit] = isCkb ? ["CKB", "iCKB"] : ["iCKB", "CKB"];
  const chain = client.addressPrefix === "ckb" ? "mainnet" : "testnet";

  const view = useMemo(() => {
    const samples = ickb
      .ickbWorthHistory(chain)
      .map(({ time, ckbPerIckb }) => ({ x: time.getTime(), y: isCkb ? 1 / ckbPerIckb : ckbPerIckb }));
    const xs = samples.map((s) => s.x);
    const ys = samples.map((s) => s.y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const px = (x: number) => ((x - minX) / (maxX - minX)) * W;
    const py = (y: number) => H - ((y - minY) / (maxY - minY)) * H;
    const line = samples.map((s) => `${px(s.x)},${py(s.y)}`).join(" ");
    const marks = [maxY, (minY + maxY) / 2, minY];
    const years = [minX, (minX + maxX) / 2, maxX].map((x) => new Date(x).getUTCFullYear());
    const tip = samples[samples.length - 1];
    return { line, area: `0,${H} ${line} ${W},${H}`, marks, years, tipTop: py(tip.y) / H };
  }, [chain, isCkb]);

  return (
    <figure>
      {/* Headed as History is, its unit in the gray of the cards' secondary text. */}
      <figcaption className="mb-4 flex items-baseline justify-between gap-4">
        <h3 className="text-xl font-play font-bold">{t("ickbChart.title", { unit: inUnit })}</h3>
        <span className="text-sm text-gray-400">{t("ickbChart.inUnit", { unit: outUnit })}</span>
      </figcaption>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2">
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
            className="absolute right-0 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 ring-2 ring-gray-900"
            style={{ top: `${view.tipTop * 100}%` }}
          />
        </div>
        <div className="relative h-28 w-12 text-xs text-gray-400 tabular-nums">
          {view.marks.map((m, i) => (
            <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
              {m.toFixed(2)}
            </span>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-gray-400">
          {view.years.map((y, i) => (
            <span key={i}>{y}</span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-gray-400">{t(isCkb ? "ickbChart.captionCkb" : "ickbChart.captionIckb")}</p>
    </figure>
  );
}
