import { Pin, SlidersHorizontal } from "lucide-react";
import Card from "../../../components/Card";
import { PIN_DELAY_MAX_SECONDS } from "../../../data/shopee/livestream/reply.data";
import type { ShopeeLiveConfig } from "../../../common/type/shopee-live.type";
import { useSetupHook } from "../hook/use-setup.hook";
import type { SetupPageProps } from "../interface/setup-page.interface";
import ReplySettings from "./reply-settings.setup-page";

const TOGGLES: { key: keyof Pick<ShopeeLiveConfig, "autoPinEnabled" | "aiCommentEnabled" | "videoSignalEnabled">; label: string; hint: string }[] = [
  { key: "autoPinEnabled", label: "Auto pin product", hint: "Pin the product a viewer mentions in a comment." },
  { key: "aiCommentEnabled", label: "AI comment", hint: "Post AI-generated comments to keep the chat active." },
  { key: "videoSignalEnabled", label: "Video signal", hint: "Switch the OBS product video when a product is pinned." },
];

export default function SetupPageComponent({ darkMode, showToast, addLog }: SetupPageProps) {
  const setup = useSetupHook({ showToast, addLog });
  const { config } = setup;
  const muted = darkMode ? "text-white/55" : "text-slate-500";
  const strong = darkMode ? "text-white" : "text-slate-900";
  const panel = darkMode ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50";

  return (
    <Card darkMode={darkMode}>
      <div className="space-y-5">
        <div>
          <h2 className={`flex items-center gap-2 text-2xl font-bold ${strong}`}>
            <SlidersHorizontal className="h-6 w-6" /> Shopee Livestream Setup
          </h2>
          <p className={`mt-1 text-sm ${muted}`}>Automation and auto-reply for Shopee live · mock data, kept for this browser tab</p>
        </div>

        <section className={`space-y-3 rounded-2xl border p-4 ${panel}`}>
          <h3 className={`flex items-center gap-2 text-lg font-semibold ${strong}`}>
            <Pin className="h-5 w-5 text-orange-400" /> Automation
          </h3>
          {!config ? <div className={`text-sm ${muted}`}>Loading...</div> : (
            <>
              {TOGGLES.map((t) => (
                <label key={t.key} className="flex cursor-pointer items-start justify-between gap-4">
                  <span>
                    <span className={`block text-sm font-medium ${strong}`}>{t.label}</span>
                    <span className={`block text-xs ${muted}`}>{t.hint}</span>
                  </span>
                  <input type="checkbox" checked={config[t.key]} onChange={(e) => setup.updateConfig({ [t.key]: e.target.checked })} className="mt-1 h-4 w-4" />
                </label>
              ))}
              <label className="block pt-1">
                <span className={`mb-1 flex justify-between text-sm ${strong}`}>
                  <span>Pin delay</span><span className="tabular-nums">{config.pinDelaySeconds}s</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={PIN_DELAY_MAX_SECONDS}
                  value={config.pinDelaySeconds}
                  disabled={!config.autoPinEnabled}
                  onChange={(e) => setup.updateConfig({ pinDelaySeconds: Number(e.target.value) })}
                  className="w-full accent-orange-500"
                />
              </label>
            </>
          )}
        </section>

        <ReplySettings darkMode={darkMode} setup={setup} />

        <section className={`rounded-2xl border p-4 ${panel}`}>
          <h3 className={`mb-2 text-lg font-semibold ${strong}`}>Q&amp;A mapping ({setup.qaEntries.length})</h3>
          <div className="space-y-1.5">
            {setup.qaEntries.map((qa) => (
              <div key={qa.id} className={`text-sm ${strong}`}>
                <span className={`mr-2 font-mono text-xs ${muted}`}>{qa.id}</span>
                <span className="font-medium">{qa.keywords.join(", ")}</span>
                <span className={muted}> → {qa.answer}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Card>
  );
}
