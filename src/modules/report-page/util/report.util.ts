import type { ShopeeSessionSummary } from "../../../common/type/shopee-live.type";
import type { ReportSummary } from "../interface/report-page.interface";

/** Test sessions are excluded from totals, like livestream-admin does. */
export const buildReportSummary = (sessions: ShopeeSessionSummary[]): ReportSummary => {
  const real = sessions.filter((s) => !s.isTest);
  const totalGmv = real.reduce((sum, s) => sum + s.gmv, 0);
  const totalOrders = real.reduce((sum, s) => sum + s.orders, 0);
  const totalViews = real.reduce((sum, s) => sum + s.views, 0);

  return {
    sessions: real.length,
    totalGmv,
    totalOrders,
    totalViews,
    peakCcu: real.reduce((max, s) => Math.max(max, s.peakCcu), 0),
    conversionRate: totalViews ? (totalOrders / totalViews) * 100 : 0,
    avgOrderValue: totalOrders ? totalGmv / totalOrders : 0,
  };
};

export const durationMinutes = (s: ShopeeSessionSummary): number =>
  Math.max(0, Math.round((new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60_000));

export const formatDuration = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

/** Polyline points for a tiny inline SVG chart (width x height). */
export const toSparkline = (values: number[], width: number, height: number): string => {
  if (values.length === 0) return "";
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((v, i) => `${(i * step).toFixed(1)},${(height - (v / max) * height).toFixed(1)}`).join(" ");
};
