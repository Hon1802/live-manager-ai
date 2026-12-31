import type { ManagementPlatform } from "../../../common/type/app.type";

export type ReportSummary = {
  sessions: number;
  totalGmv: number;
  totalOrders: number;
  totalViews: number;
  peakCcu: number;
  /** orders / views, in % */
  conversionRate: number;
  avgOrderValue: number;
};

export type ReportPageProps = {
  darkMode: boolean;
  managementPlatform: ManagementPlatform;
};
