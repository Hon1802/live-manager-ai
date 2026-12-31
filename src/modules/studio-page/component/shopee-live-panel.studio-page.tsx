import { Activity, Play, Radio, Square } from "lucide-react";
import Card from "../../../components/Card";
import { formatVnd, formatVndCompact } from "../../../common/util/currency.util";
import { ZERO_SHOPEE_METRIC } from "../../../service/marketplace/shopee/shopee-live-mock.service";
import type { ShopeeLiveSlice } from "../hook/use-shopee-live.hook";

type ShopeeLivePanelProps = {
  darkMode: boolean;
  shopeeLive: ShopeeLiveSlice;
};

const formatTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleTimeString("vi-VN") : "—");
const formatSeconds = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;
const n = (v: number) => v.toLocaleString("vi-VN");

export default function ShopeeLivePanel({ darkMode, shopeeLive }: ShopeeLivePanelProps) {
  const { shopeeSessionStatus: status, shopeeMetrics } = shopeeLive;
  const active = Boolean(status?.active);
  const m = shopeeMetrics?.metric ?? ZERO_SHOPEE_METRIC;

  const muted = darkMode ? "text-white/55" : "text-slate-500";
  const strong = darkMode ? "text-white" : "text-slate-900";
  const panel = darkMode ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50";
  const input = `rounded-2xl border px-3 py-2.5 text-sm outline-none ${
    darkMode ? "border-white/10 bg-slate-900/70 text-white placeholder:text-white/35" : "border-slate-200 bg-white text-slate-800"
  }`;

  const chip = (on: boolean, label: string) => (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${on ? "bg-emerald-500/15 text-emerald-500" : "bg-slate-500/15 " + muted}`}>
      {label}
    </span>
  );

  const tiles = [
    { label: "GMV", value: formatVndCompact(m.gmv) },
    { label: "Orders", value: n(m.orders) },
    { label: "CCU", value: n(m.ccu) },
    { label: "Watched > 1 min", value: n(m.engageCcu1m) },
    { label: "Peak CCU", value: n(m.peakCcu) },
    { label: "Views", value: n(m.views) },
    { label: "Add to cart", value: n(m.atc) },
    { label: "CTR", value: `${m.ctr.toFixed(2)}%` },
    { label: "Checkout rate", value: `${m.co.toFixed(2)}%` },
    { label: "Likes", value: n(m.likes) },
    { label: "Comments", value: n(m.comments) },
    { label: "Shares", value: n(m.shares) },
    { label: "Avg. watch time", value: formatSeconds(m.avgViewingDuration) },
  ];

  return (
    <Card darkMode={darkMode}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className={`flex items-center gap-2 text-xl font-bold ${strong}`}>
              <Radio className={`h-5 w-5 ${active ? "text-red-500" : muted}`} /> Shopee Live Session
            </h3>
            <p className={`mt-1 text-xs ${muted}`}>
              Manual session by chat room ID · status polled every 10s · mock data
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {chip(active, active ? `ONGOING · ${status?.sessionId}` : "NO SESSION")}
            {chip(Boolean(status?.workerAlive), "worker")}
            {chip(Boolean(status?.polling), "polling")}
            <span className={`text-[11px] ${muted}`}>Last polled: {formatTime(status?.lastPolledAt)}</span>
          </div>
        </div>

        <div className="grid gap-2 md:grid-cols-[1fr_1.4fr_auto_auto]">
          <input
            value={shopeeLive.chatRoomIdInput}
            onChange={(e) => shopeeLive.setChatRoomIdInput(e.target.value.replace(/\D/g, ""))}
            placeholder="Chat room ID (e.g. 12345678)"
            inputMode="numeric"
            disabled={active}
            className={input}
          />
          <input
            value={shopeeLive.sessionTitleInput}
            onChange={(e) => shopeeLive.setSessionTitleInput(e.target.value)}
            placeholder="Session title (optional)"
            disabled={active}
            className={input}
          />
          <button
            onClick={shopeeLive.onStartShopeeSession}
            disabled={active || shopeeLive.isStartingSession || !shopeeLive.chatRoomIdInput}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Play className="h-4 w-4" /> {shopeeLive.isStartingSession ? "Starting..." : "Start session"}
          </button>
          <button
            onClick={shopeeLive.onEndShopeeSession}
            disabled={!active || shopeeLive.isEndingSession}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Square className="h-4 w-4" /> {shopeeLive.isEndingSession ? "Ending..." : "End session"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {tiles.map((t) => (
            <div key={t.label} className={`rounded-2xl border px-3 py-2.5 ${panel}`}>
              <div className={`text-[11px] uppercase tracking-wide ${muted}`}>{t.label}</div>
              <div className={`mt-0.5 text-lg font-bold tabular-nums ${strong}`}>{t.value}</div>
            </div>
          ))}
        </div>

        <div className={`overflow-x-auto rounded-2xl border ${panel}`}>
          <div className={`flex items-center gap-2 px-4 pt-3 text-sm font-semibold ${strong}`}>
            <Activity className="h-4 w-4 text-orange-400" /> Item metrics
            <span className={`text-xs font-normal ${muted}`}>
              {shopeeMetrics ? `updated ${formatTime(shopeeMetrics.metricUpdatedAt)}` : "start a session to collect metrics"}
            </span>
          </div>
          <table className={`mt-2 min-w-full text-left text-sm ${strong}`}>
            <thead className={muted}>
              <tr>
                <th className="px-4 py-2">Product</th>
                <th className="px-4 py-2 text-right">Price</th>
                <th className="px-4 py-2 text-right">Clicks</th>
                <th className="px-4 py-2 text-right">ATC</th>
                <th className="px-4 py-2 text-right">Sold</th>
              </tr>
            </thead>
            <tbody>
              {(shopeeMetrics?.items ?? []).map((item) => (
                <tr key={item.itemId} className={`border-t ${darkMode ? "border-white/5" : "border-slate-200"}`}>
                  <td className="px-4 py-2">{item.name}</td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {formatVnd(item.currentPrice)}
                    <span className={`ml-1 text-xs line-through ${muted}`}>{formatVnd(item.originalPrice)}</span>
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">{n(item.itemClicks)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{n(item.atc)}</td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums">{n(item.soldItems)}</td>
                </tr>
              ))}
              {!shopeeMetrics ? (
                <tr>
                  <td colSpan={5} className={`px-4 py-4 text-center text-sm ${muted}`}>No running session.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}
