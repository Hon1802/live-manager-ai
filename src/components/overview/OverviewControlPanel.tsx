import { Clock3, Copy, Eye, Package, Play, Upload } from "lucide-react";
import type { OverviewTabProps } from "./overview-tab.type";

function getDatePart(value: string) {
  return value && value.includes("T") ? value.split("T")[0] : "";
}

function getTimePart(value: string) {
  return value && value.includes("T") ? value.split("T")[1]?.slice(0, 5) || "" : "";
}

function updateDateTime(currentValue: string, part: "date" | "time", nextValue: string) {
  const date = part === "date" ? nextValue : getDatePart(currentValue);
  const time = part === "time" ? nextValue : getTimePart(currentValue);
  if (!date && !time) return "";
  return `${date || ""}T${time || "00:00"}`;
}

export default function OverviewControlPanel(props: OverviewTabProps) {
  const dark = props.darkMode;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <label className={`flex cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed hover:border-indigo-400 px-4 py-3 ${dark ? "border-white/10 bg-slate-900/40 text-white/80" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
          {props.coverPreview ? <img alt="" src={props.coverPreview} className="h-24 w-20 rounded-lg object-cover" /> : <Upload className="h-5 w-5 text-indigo-400" />}
          <span className="text-sm font-semibold">{props.coverPreview ? "Đổi ảnh bìa" : "Tải ảnh bìa lên"}</span>
          <input type="file" accept="image/*" className="hidden" onChange={props.onCoverChange} />
        </label>

        <div className="grid grid-cols-2 gap-2">
          {(["start", "end"] as const).map(point => {
            const start = point === "start";
            const value = start ? props.scheduleStart : props.scheduleEnd;
            const setValue = start ? props.setScheduleStart : props.setScheduleEnd;
            const label = start ? "bắt đầu" : "kết thúc";
            return (
              <fieldset key={point} className="col-span-2 grid grid-cols-2 gap-2">
                <legend className="mb-1 text-xs font-semibold">{start ? "Bắt đầu" : "Kết thúc"}</legend>
                {(["date", "time"] as const).map(part => (
                  <input key={part} type={part} aria-label={`${part === "date" ? "Ngày" : "Giờ"} ${label}`}
                    value={part === "date" ? getDatePart(value) : getTimePart(value)}
                    onChange={event => setValue(updateDateTime(value, part, event.target.value))}
                    className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-2 py-2 text-sm" />
                ))}
              </fieldset>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2 grid-cols-2 xl:grid-cols-4">
        <button onClick={props.onCreateSession} disabled={props.isCreatingSession || !props.coverPreview || !(props.sessionState === "draft" || props.sessionState === "ended")} className="rounded-2xl bg-emerald-600/90 px-4 py-3 text-sm font-semibold text-white disabled:bg-emerald-900/30">{props.isCreatingSession ? "Đang tạo…" : "Tạo phiên"}</button>
        <button onClick={props.onGenerateUrl} disabled={props.isGeneratingUrl || props.sessionState === "draft"} className="rounded-2xl bg-cyan-600/90 px-4 py-3 text-sm font-semibold text-white disabled:bg-cyan-900/30">{props.isGeneratingUrl ? "Đang tạo…" : "Tạo URL"}</button>
        <button onClick={props.onStartStream} disabled={props.isStartingStream || !(props.sessionState === "created" || props.sessionState === "scheduled")} className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:bg-indigo-900/30">{props.isStartingStream ? "Đang phát…" : "Bắt đầu phát"}</button>
        <button onClick={props.onEndStream} disabled={props.isEndingStream || props.sessionState !== "live"} className="rounded-2xl bg-red-600/90 px-4 py-3 text-sm font-semibold text-white disabled:bg-red-900/30">{props.isEndingStream ? "Đang dừng…" : "Kết thúc"}</button>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div className={`rounded-2xl border p-3 ${dark ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50"}`}>
          <div className={`mb-2 text-xs uppercase tracking-wide ${dark ? "text-white/45" : "text-slate-500"}`}>URL phát</div>
          <div className="flex items-start gap-2">
            <div className={`min-w-0 flex-1 break-all text-xs ${dark ? "text-white" : "text-slate-700"}`}>{props.streamUrl || "Chưa tạo"}</div>
            <button title="Sao chép URL" onClick={props.onCopyStreamUrl} disabled={!props.streamUrl} className={`rounded-xl border px-2 py-1 text-xs ${dark ? "border-white/10 bg-white/5 text-white" : "border-slate-200 bg-white"}`}><Copy className="h-3.5 w-3.5" /></button>
          </div>
        </div>
        <div className={`rounded-2xl border p-3 ${dark ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50"}`}>
          <div className={`mb-2 text-xs uppercase tracking-wide ${dark ? "text-white/45" : "text-slate-500"}`}>
            <Clock3 className="mr-1 inline h-3.5 w-3.5" />Lịch phát
          </div>
          <div className={`text-sm font-semibold ${dark ? "text-white" : "text-slate-900"}`}>{getDatePart(props.scheduleStart) ? new Date(props.scheduleStart).toLocaleString("vi-VN") : "Chưa đặt lịch"}</div>
          {props.isScheduleRangeInvalid ? <div className="mt-1 text-xs text-red-400">Giờ kết thúc phải sau giờ bắt đầu.</div> : null}
        </div>
        <div className={`rounded-2xl border p-3 ${dark ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50"}`}>
          <div className={`text-xs ${dark ? "text-white/70" : "text-slate-600"}`}>
            <span className="inline-flex items-center gap-1"><Package className="h-3.5 w-3.5" /> {props.selectedProducts.length} sản phẩm</span>
            <span className="mx-2">·</span>
            <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {props.visibleProductId ? `#${props.visibleProductId}` : "Chưa ghim"}</span>
            <span className="mx-2">·</span>
            <span className="inline-flex items-center gap-1"><Play className="h-3.5 w-3.5" /> Xem trước</span>
          </div>
        </div>
      </div>
    </div>
  );
}
