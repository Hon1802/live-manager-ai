import { useState } from "react";
import LiveReview from "./live-review.studio-page";
import OverviewTab from "../../../components/OverviewTab";
import type { OverviewTabProps } from "../../../components/overview/overview-tab.type";
import type { ShopeeLiveSlice } from "../hook/use-shopee-live.hook";
import ShopeeLivePanel from "./shopee-live-panel.studio-page";

type StudioPageComponentProps = OverviewTabProps & {
  shopeeLive: ShopeeLiveSlice;
};

export default function StudioPageComponent({ shopeeLive, ...props }: StudioPageComponentProps) {
  const [review, setReview] = useState(true);
  if (props.managementPlatform !== "Shopee") return <OverviewTab {...props} />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {["Kiểm tra quyền Shopee", "Phòng live & OBS"].map((label, index) => (
          <button key={label} type="button" onClick={() => setReview(index === 0)}
            aria-pressed={review === (index === 0)}
            className={"rounded-xl px-4 py-2 text-sm font-semibold " + (review === (index === 0)
              ? "bg-violet-700 text-white" : props.darkMode ? "bg-white/10 text-white" : "bg-slate-200 text-slate-700")}>
            {label}
          </button>
        ))}
      </div>
      <div hidden={!review}><LiveReview darkMode={props.darkMode} /></div>
      <div hidden={review} className="space-y-5">
        <ShopeeLivePanel darkMode={props.darkMode} shopeeLive={shopeeLive} />
        <OverviewTab {...props} />
      </div>
    </div>
  );
}
