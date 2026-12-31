import { useCallback, useEffect, useState } from "react";
import type { ManagementPlatform } from "../../../common/type/app.type";
import type {
  ShopeeManualSessionStatus,
  ShopeeRealtimeSessionMetrics,
} from "../../../common/type/shopee-live.type";
import {
  endManualSession,
  getManualSessionStatus,
  getRealtimeSessionMetrics,
  startManualSession,
} from "../../../service/marketplace/shopee/shopee-live-mock.service";

/** Same cadence as livestream-admin (status 10s); metrics faster so the mock feels live. */
const STATUS_POLL_MS = 10_000;
const METRIC_POLL_MS = 5_000;

type UseShopeeLiveHookArgs = {
  enabled: boolean;
  hostName: string;
  addLog: (
    action: string,
    detail: string,
    meta?: { platform?: ManagementPlatform; result?: "success" | "error" | "info"; errorCode?: string }
  ) => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
};

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export const useShopeeLiveHook = ({ enabled, hostName, addLog, showToast }: UseShopeeLiveHookArgs) => {
  const [status, setStatus] = useState<ShopeeManualSessionStatus | null>(null);
  const [metrics, setMetrics] = useState<ShopeeRealtimeSessionMetrics | null>(null);
  const [chatRoomIdInput, setChatRoomIdInput] = useState<string>("");
  const [sessionTitleInput, setSessionTitleInput] = useState<string>("");
  const [isStartingSession, setIsStartingSession] = useState<boolean>(false);
  const [isEndingSession, setIsEndingSession] = useState<boolean>(false);

  const applyStatus = useCallback((next: ShopeeManualSessionStatus) => {
    setStatus(next);
    if (!next.active) setMetrics(null);
  }, []);

  const refreshStatus = useCallback(() => getManualSessionStatus().then(applyStatus), [applyStatus]);

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const load = () =>
      getManualSessionStatus().then((next) => {
        if (!disposed) applyStatus(next);
      });
    void load();
    const id = window.setInterval(() => void load(), STATUS_POLL_MS);
    return () => {
      disposed = true;
      window.clearInterval(id);
    };
  }, [enabled, applyStatus]);

  const isActive = Boolean(status?.active);

  useEffect(() => {
    if (!enabled || !isActive) return;
    let disposed = false;
    const poll = () =>
      getRealtimeSessionMetrics().then((next) => {
        if (!disposed) setMetrics(next);
      });
    void poll();
    const id = window.setInterval(() => void poll(), METRIC_POLL_MS);
    return () => {
      disposed = true;
      window.clearInterval(id);
    };
  }, [enabled, isActive]);

  const onStartShopeeSession = async () => {
    setIsStartingSession(true);
    try {
      const next = await startManualSession(chatRoomIdInput, sessionTitleInput);
      setStatus(next);
      addLog("Shopee session started", `Session ${next.sessionId} · chat room ${next.chatRoomId}`, {
        platform: "Shopee",
        result: "success",
      });
      showToast("Shopee live session started.", "success");
    } catch (error) {
      const message = errorMessage(error, "Failed to start Shopee session.");
      addLog("Shopee session start failed", message, { platform: "Shopee", result: "error", errorCode: "SHOPEE_START_FAILED" });
      showToast(message, "error");
    } finally {
      setIsStartingSession(false);
    }
  };

  const onEndShopeeSession = async () => {
    if (!window.confirm("End the running Shopee live session?")) return;
    setIsEndingSession(true);
    try {
      const result = await endManualSession(hostName);
      await refreshStatus();
      setSessionTitleInput("");
      addLog("Shopee session ended", `Session ${result.sessionId} · ${result.totalComments} comments collected`, {
        platform: "Shopee",
        result: "success",
      });
      showToast(`Session ended — ${result.totalComments} comments collected.`, "success");
    } catch (error) {
      const message = errorMessage(error, "Failed to end Shopee session.");
      addLog("Shopee session end failed", message, { platform: "Shopee", result: "error", errorCode: "SHOPEE_END_FAILED" });
      showToast(message, "error");
    } finally {
      setIsEndingSession(false);
    }
  };

  return {
    shopeeSessionStatus: status,
    shopeeMetrics: metrics,
    chatRoomIdInput,
    setChatRoomIdInput,
    sessionTitleInput,
    setSessionTitleInput,
    isStartingSession,
    isEndingSession,
    onStartShopeeSession,
    onEndShopeeSession,
  };
};

export type ShopeeLiveSlice = ReturnType<typeof useShopeeLiveHook>;
