import type { ShopeeSessionSummaryDetail } from "../../../common/type/shopee-live.type";
import { formatVnd, formatVndCompact } from "../../../common/util/currency.util";
import { toSparkline } from "../util/report.util";

type SessionDetailProps = {
  darkMode: boolean;
  detail: ShopeeSessionSummaryDetail | null;
};

const CHART_W = 320;
const CHART_H = 70;

export default function SessionDetail({ darkMode, detail }: SessionDetailProps) {
  const muted = darkMode ? "text-white/55" : "text-slate-500";
  const strong = darkMode ? "text-white" : "text-slate-900";
  const panel = darkMode ? "border-white/10 bg-black/30" : "border-slate-200 bg-white";

  if (!detail) return <div className={`px-4 py-6 text-sm ${muted}`}>Loading session detail...</div>;

  const { summary, items, snapshots } = detail;
  const charts = [
    { label: "GMV", color: "#f4511e", values: snapshots.map((s) => s.gmv), last: formatVndCompact(summary.gmv) },
    { label: "CCU", color: "#1976d2", values: snapshots.map((s) => s.ccu), last: `peak ${summary.peakCcu.toLocaleString("vi-VN")}` },
    { label: "Orders", color: "#2e7d32", values: snapshots.map((s) => s.orders), last: summary.orders.toLocaleString("vi-VN") },
  ];

  return (
    <div className="space-y-4 px-4 py-4">
      <div className="grid gap-3 md:grid-cols-3">
        {charts.map((c) => (
          <div key={c.label} className={`rounded-xl border p-3 ${panel}`}>
            <div className={`mb-2 flex justify-between text-xs ${muted}`}>
              <span className="font-semibold" style={{ color: c.color }}>{c.label}</span>
              <span>{c.last}</span>
            </div>
            {c.values.length ? (
              <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="h-16 w-full" preserveAspectRatio="none" role="img" aria-label={`${c.label} trend`}>
                <polyline fill="none" stroke={c.color} strokeWidth="2" vectorEffect="non-scaling-stroke" points={toSparkline(c.values, CHART_W, CHART_H)} />
              </svg>
            ) : (
              <div className={`py-5 text-center text-xs ${muted}`}>No snapshots</div>
            )}
          </div>
        ))}
      </div>

      <div className={`text-xs ${muted}`}>
        CTR {summary.ctr.toFixed(2)}% · Checkout {summary.co.toFixed(2)}% · ATC {summary.atc.toLocaleString("vi-VN")} ·
        Likes {summary.likes.toLocaleString("vi-VN")} · Shares {summary.shares.toLocaleString("vi-VN")} · Avg watch{" "}
        {Math.floor(summary.avgViewingDuration / 60)}m {summary.avgViewingDuration % 60}s
      </div>

      <table className={`min-w-full text-left text-sm ${strong}`}>
        <thead className={muted}>
          <tr>
            <th className="py-1.5 pr-4">Product</th>
            <th className="py-1.5 pr-4 text-right">Price</th>
            <th className="py-1.5 pr-4 text-right">Clicks</th>
            <th className="py-1.5 pr-4 text-right">ATC</th>
            <th className="py-1.5 text-right">Sold</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.itemId} className={`border-t ${darkMode ? "border-white/5" : "border-slate-200"}`}>
              <td className="py-1.5 pr-4">{item.name}</td>
              <td className="py-1.5 pr-4 text-right tabular-nums">{formatVnd(item.currentPrice)}</td>
              <td className="py-1.5 pr-4 text-right tabular-nums">{item.itemClicks.toLocaleString("vi-VN")}</td>
              <td className="py-1.5 pr-4 text-right tabular-nums">{item.atc.toLocaleString("vi-VN")}</td>
              <td className="py-1.5 text-right font-semibold tabular-nums">{item.soldItems.toLocaleString("vi-VN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
