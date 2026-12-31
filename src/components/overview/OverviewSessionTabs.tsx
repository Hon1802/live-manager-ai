import { Activity, ListChecks, Settings2 } from "lucide-react";
import type { ManagementPlatform } from "../../common/type/app.type";

type SessionPanel = "controls" | "obs" | "logs";

type OverviewSessionTabsProps = {
  darkMode: boolean;
  managementPlatform: ManagementPlatform;
  activePanel: SessionPanel;
  onChangePanel: (panel: SessionPanel) => void;
};

const tabs: { key: SessionPanel; label: string; icon: typeof Activity }[] = [
  { key: "controls", label: "Phiên live", icon: Settings2 },
  { key: "obs", label: "OBS", icon: Activity },
  { key: "logs", label: "Nhật ký", icon: ListChecks },
];

export default function OverviewSessionTabs({
  darkMode,
  managementPlatform,
  activePanel,
  onChangePanel,
}: OverviewSessionTabsProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={`text-2xl font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
          Điều khiển phiên {managementPlatform === "Tiktok" ? "TikTok" : managementPlatform}
        </h2>
      </div>

      <div className={`flex flex-wrap gap-2 rounded-2xl border p-2 ${darkMode ? "border-white/10 bg-white/5" : "border-slate-200 bg-slate-100"}`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activePanel === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onChangePanel(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white"
                  : darkMode
                    ? "text-white/80 hover:bg-white/10"
                    : "text-slate-700 hover:bg-white"
              }`}
            >
              <Icon className="h-4 w-4" /> {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
