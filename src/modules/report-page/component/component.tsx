import { Fragment } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import Card from "../../../components/Card";
import { formatVnd, formatVndCompact } from "../../../common/util/currency.util";
import { useReportHook } from "../hook/use-report.hook";
import { durationMinutes, formatDuration } from "../util/report.util";
import type { ReportPageProps } from "../interface/report-page.interface";
import SessionDetail from "./session-detail.report-page";

export default function ReportPageComponent({ darkMode, managementPlatform }: ReportPageProps) {
  const { isShopee, isLoading, sessions, summary, selectedId, selectedDetail, toggleSession } =
    useReportHook(managementPlatform);

  const muted = darkMode ? "text-white/60" : "text-slate-500";
  const strong = darkMode ? "text-white" : "text-slate-900";
  const panel = darkMode ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50";

  if (!isShopee) {
    return (
      <Card darkMode={darkMode}>
        <h2 className={`text-2xl font-bold ${strong}`}>Tiktok Livestream Report</h2>
        <p className={`mt-2 text-sm ${muted}`}>
          TikTok sessions use realtime data from the TikTok connector, so no mock history is shown here. Switch to
          Shopee to see the session report.
        </p>
      </Card>
    );
  }

  const kpis = [
    { label: "Total GMV", value: formatVndCompact(summary.totalGmv) },
    { label: "Orders", value: summary.totalOrders.toLocaleString("vi-VN") },
    { label: "Views", value: summary.totalViews.toLocaleString("vi-VN") },
    { label: "Peak CCU", value: summary.peakCcu.toLocaleString("vi-VN") },
    { label: "Orders / views", value: `${summary.conversionRate.toFixed(2)}%` },
    { label: "Avg. order value", value: formatVnd(Math.round(summary.avgOrderValue)) },
  ];

  return (
    <Card darkMode={darkMode}>
      <div className="space-y-6">
        <div>
          <h2 className={`text-2xl font-bold ${strong}`}>Shopee Livestream Report</h2>
          <p className={`mt-1 text-sm ${muted}`}>
            {summary.sessions} session(s), test sessions excluded from totals · click a session for detail · mock data
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className={`rounded-2xl border px-4 py-3 ${panel}`}>
              <div className={`text-xs uppercase tracking-[0.14em] ${muted}`}>{kpi.label}</div>
              <div className={`mt-1 text-2xl font-bold tabular-nums ${strong}`}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className={`overflow-x-auto rounded-2xl border ${panel}`}>
          <table className={`min-w-full text-left text-sm ${strong}`}>
            <thead className={`border-b ${darkMode ? "border-white/10" : "border-slate-200"} ${muted}`}>
              <tr>
                <th className="px-4 py-3">Session</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3 text-right">Peak CCU</th>
                <th className="px-4 py-3 text-right">Comments</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">GMV</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className={`px-4 py-6 text-center ${muted}`}>Loading sessions...</td></tr>
              ) : null}
              {sessions.map((s) => {
                const open = selectedId === s.sessionId;
                return (
                  <Fragment key={s.sessionId}>
                    <tr
                      onClick={() => toggleSession(s.sessionId)}
                      className={`cursor-pointer border-b last:border-none ${darkMode ? "border-white/5 hover:bg-white/5" : "border-slate-200 hover:bg-white"}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          {s.title}
                          {s.isTest ? <span className="rounded bg-slate-500/20 px-1.5 text-[10px]">TEST</span> : null}
                        </div>
                        <div className={`pl-5 text-xs ${muted}`}>{s.sessionId} · {s.host}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {new Date(s.startedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td className="px-4 py-3">{formatDuration(durationMinutes(s))}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{s.peakCcu.toLocaleString("vi-VN")}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{s.comments.toLocaleString("vi-VN")}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{s.orders.toLocaleString("vi-VN")}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatVndCompact(s.gmv)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          s.endReason === "normal" ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"
                        }`}>
                          {s.endReason === "normal" ? "completed" : "interrupted"}
                        </span>
                      </td>
                    </tr>
                    {open ? (
                      <tr className={darkMode ? "bg-black/20" : "bg-white"}>
                        <td colSpan={8}><SessionDetail darkMode={darkMode} detail={selectedDetail} /></td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}
