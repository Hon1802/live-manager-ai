import { MessageSquareReply } from "lucide-react";
import type { ShopeeReplyDetailField, ShopeeReplyDetailMode } from "../../../common/type/shopee-live.type";
import type { SetupSlice } from "../hook/use-setup.hook";
import { DETAIL_FIELD_LABEL, DETAIL_MODE_LABEL, REPLY_PLACEHOLDERS, toggleItem } from "../util/setup.util";

type ReplySettingsProps = {
  darkMode: boolean;
  setup: SetupSlice;
};

export default function ReplySettings({ darkMode, setup }: ReplySettingsProps) {
  const { reply, preview } = setup;
  const muted = darkMode ? "text-white/55" : "text-slate-500";
  const strong = darkMode ? "text-white" : "text-slate-900";
  const panel = darkMode ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50";
  const field = `w-full rounded-xl border px-3 py-2 text-sm outline-none ${
    darkMode ? "border-white/10 bg-slate-950/60 text-white" : "border-slate-200 bg-white text-slate-800"
  }`;

  if (!reply) return <div className={`text-sm ${muted}`}>Loading reply settings...</div>;

  const numberField = (label: string, value: number, key: "answerCooldownSeconds" | "fallbackCooldownSeconds" | "maxRepliesPerMinute") => (
    <label className="block">
      <span className={`mb-1 block text-xs ${muted}`}>{label}</span>
      <input type="number" min={0} value={value} onChange={(e) => setup.updateReply({ [key]: Number(e.target.value) })} className={field} />
    </label>
  );

  return (
    <section className={`space-y-4 rounded-2xl border p-4 ${panel}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className={`flex items-center gap-2 text-lg font-semibold ${strong}`}>
          <MessageSquareReply className="h-5 w-5 text-orange-400" /> Auto reply to questions
        </h3>
        <label className={`inline-flex items-center gap-2 text-sm font-medium ${strong}`}>
          <input type="checkbox" checked={reply.enabled} onChange={(e) => setup.updateReply({ enabled: e.target.checked })} className="h-4 w-4" />
          Enabled
        </label>
      </div>

      <div className={`text-xs ${muted}`}>Placeholders: {REPLY_PLACEHOLDERS.join(" ")}</div>

      <label className="block">
        <span className={`mb-1 block text-xs ${muted}`}>Template when a Q&amp;A answer matches (must contain {"{answer}"})</span>
        <textarea rows={2} value={reply.templateAnswer} onChange={(e) => setup.updateReply({ templateAnswer: e.target.value })} className={field} />
      </label>
      <label className="block">
        <span className={`mb-1 block text-xs ${muted}`}>Fallback template when no answer matches</span>
        <textarea rows={2} value={reply.templateFallback} onChange={(e) => setup.updateReply({ templateFallback: e.target.value })} className={field} />
      </label>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className={`mb-1 block text-xs ${muted}`}>Product detail</span>
          <select value={reply.detailMode} onChange={(e) => setup.updateReply({ detailMode: e.target.value as ShopeeReplyDetailMode })} className={field}>
            {(Object.keys(DETAIL_MODE_LABEL) as ShopeeReplyDetailMode[]).map((mode) => (
              <option key={mode} value={mode}>{DETAIL_MODE_LABEL[mode]}</option>
            ))}
          </select>
        </label>
        <div>
          <span className={`mb-1 block text-xs ${muted}`}>Detail fields</span>
          <div className="flex flex-wrap gap-3 pt-1.5">
            {(Object.keys(DETAIL_FIELD_LABEL) as ShopeeReplyDetailField[]).map((f) => (
              <label key={f} className={`inline-flex items-center gap-1.5 text-sm ${strong}`}>
                <input type="checkbox" checked={reply.detailFields.includes(f)} onChange={() => setup.updateReply({ detailFields: toggleItem(reply.detailFields, f) })} />
                {DETAIL_FIELD_LABEL[f]}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {numberField("Answer cooldown (s)", reply.answerCooldownSeconds, "answerCooldownSeconds")}
        {numberField("Fallback cooldown (s)", reply.fallbackCooldownSeconds, "fallbackCooldownSeconds")}
        {numberField("Max replies / minute", reply.maxRepliesPerMinute, "maxRepliesPerMinute")}
      </div>

      <div className="flex gap-2">
        <button onClick={setup.onSaveReply} disabled={!setup.isReplyDirty || setup.isSavingReply} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
          {setup.isSavingReply ? "Saving..." : "Save"}
        </button>
        <button onClick={setup.onResetReply} disabled={!setup.isReplyDirty} className={`rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-40 ${darkMode ? "border-white/15 text-white" : "border-slate-300 text-slate-700"}`}>
          Reset
        </button>
      </div>

      <div className={`space-y-2 rounded-xl border p-3 ${darkMode ? "border-white/10 bg-black/30" : "border-slate-200 bg-white"}`}>
        <div className={`text-sm font-semibold ${strong}`}>Preview</div>
        <div className="grid gap-2 md:grid-cols-[180px_1fr]">
          <input value={setup.previewUser} onChange={(e) => setup.setPreviewUser(e.target.value)} placeholder="username" className={field} />
          <input value={setup.previewQuestion} onChange={(e) => setup.setPreviewQuestion(e.target.value)} placeholder="Viewer comment" className={field} />
        </div>
        {preview ? (
          <>
            <div className={`rounded-lg px-3 py-2 text-sm ${darkMode ? "bg-orange-500/10 text-orange-100" : "bg-orange-50 text-orange-900"}`}>{preview.content}</div>
            <div className={`text-xs ${muted}`}>
              {preview.matchedQaId ? `Matched ${preview.matchedQaId}` : "No Q&A matched → fallback"} ·{" "}
              {preview.isQuestion ? "detected as question" : "not a question"} ·{" "}
              <span className={preview.wouldReply ? "text-emerald-500" : "text-red-400"}>
                {preview.wouldReply ? "worker would reply" : "worker would NOT reply"}
              </span>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
