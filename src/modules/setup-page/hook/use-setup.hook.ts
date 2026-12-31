import { useEffect, useMemo, useState } from "react";
import type { ShopeeLiveConfig, ShopeeReplySettings } from "../../../common/type/shopee-live.type";
import {
  getLiveConfig,
  getQaEntries,
  getReplySettings,
  patchLiveConfig,
  previewReply,
  saveReplySettings,
} from "../../../service/marketplace/shopee/shopee-live-mock.service";
import type { SetupPageProps } from "../interface/setup-page.interface";

type UseSetupHookArgs = Pick<SetupPageProps, "showToast" | "addLog">;

export const useSetupHook = ({ showToast, addLog }: UseSetupHookArgs) => {
  const [config, setConfig] = useState<ShopeeLiveConfig | null>(null);
  const [reply, setReply] = useState<ShopeeReplySettings | null>(null);
  const [savedReply, setSavedReply] = useState<ShopeeReplySettings | null>(null);
  const [isSavingReply, setIsSavingReply] = useState<boolean>(false);
  const [previewUser, setPreviewUser] = useState<string>("linh.nguyen");
  const [previewQuestion, setPreviewQuestion] = useState<string>("Kem chống nắng da dầu dùng được không shop?");

  useEffect(() => {
    let disposed = false;
    Promise.all([getLiveConfig(), getReplySettings()]).then(([c, r]) => {
      if (disposed) return;
      setConfig(c);
      setReply(r);
      setSavedReply(r);
    });
    return () => {
      disposed = true;
    };
  }, []);

  /** Toggles save immediately, like the automation switches of livestream-admin. */
  const updateConfig = async (patch: Partial<ShopeeLiveConfig>) => {
    if (!config) return;
    setConfig({ ...config, ...patch });
    try {
      const next = await patchLiveConfig(patch);
      setConfig(next);
      addLog("Shopee live config updated", JSON.stringify(patch));
    } catch {
      showToast("Failed to update live config.", "error");
    }
  };

  const updateReply = (patch: Partial<ShopeeReplySettings>) => setReply((prev) => (prev ? { ...prev, ...patch } : prev));

  const isReplyDirty = useMemo(() => JSON.stringify(reply) !== JSON.stringify(savedReply), [reply, savedReply]);

  const onSaveReply = async () => {
    if (!reply) return;
    setIsSavingReply(true);
    try {
      const next = await saveReplySettings(reply);
      setReply(next);
      setSavedReply(next);
      addLog("Shopee reply settings saved", `enabled=${next.enabled}, max ${next.maxRepliesPerMinute}/min`);
      showToast("Reply settings saved.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to save reply settings.", "error");
    } finally {
      setIsSavingReply(false);
    }
  };

  const onResetReply = () => setReply(savedReply);

  const preview = useMemo(
    () => (reply ? previewReply(reply, previewUser, previewQuestion) : null),
    [reply, previewUser, previewQuestion]
  );

  return {
    config,
    reply,
    qaEntries: getQaEntries(),
    isReplyDirty,
    isSavingReply,
    previewUser,
    setPreviewUser,
    previewQuestion,
    setPreviewQuestion,
    preview,
    updateConfig,
    updateReply,
    onSaveReply,
    onResetReply,
  };
};

export type SetupSlice = ReturnType<typeof useSetupHook>;
