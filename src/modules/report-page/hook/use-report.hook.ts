import { useEffect, useMemo, useState } from "react";
import type { ManagementPlatform } from "../../../common/type/app.type";
import type { ShopeeSessionSummary, ShopeeSessionSummaryDetail } from "../../../common/type/shopee-live.type";
import { getSessionDetail, getSessionHistory } from "../../../service/marketplace/shopee/shopee-live-mock.service";
import { buildReportSummary } from "../util/report.util";

export const useReportHook = (managementPlatform: ManagementPlatform) => {
  const isShopee = managementPlatform === "Shopee";
  const [sessions, setSessions] = useState<ShopeeSessionSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isShopee);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ShopeeSessionSummaryDetail | null>(null);

  useEffect(() => {
    if (!isShopee) return;
    let disposed = false;
    getSessionHistory().then((list) => {
      if (disposed) return;
      setSessions(list);
      setIsLoading(false);
    });
    return () => {
      disposed = true;
    };
  }, [isShopee]);

  useEffect(() => {
    if (!selectedId) return;
    let disposed = false;
    getSessionDetail(selectedId).then((next) => {
      if (!disposed) setDetail(next);
    });
    return () => {
      disposed = true;
    };
  }, [selectedId]);

  const summary = useMemo(() => buildReportSummary(sessions), [sessions]);
  const selectedDetail = detail && detail.summary.sessionId === selectedId ? detail : null;

  const toggleSession = (sessionId: string) => setSelectedId((prev) => (prev === sessionId ? null : sessionId));

  return { isShopee, isLoading, sessions, summary, selectedId, selectedDetail, toggleSession };
};
