import { ChartColumn, LogOut, MessagesSquare, Package, Radio, Settings2 } from "lucide-react";
import type { ActiveTab } from "../../common/type/app.type";
import type { Dispatch, SetStateAction } from "react";
import { Brand, ThemeSwitch } from "./Brand";

type HeaderProps = {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  allowedTabs: ActiveTab[];
  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;
  onLogout: () => void;
};

const items: { key: ActiveTab; label: string; icon: typeof Radio }[] = [
  { key: "overview", label: "Phòng live", icon: Radio },
  { key: "products", label: "Sản phẩm", icon: Package },
  { key: "comments", label: "Bình luận", icon: MessagesSquare },
  { key: "report", label: "Báo cáo", icon: ChartColumn },
  { key: "setup", label: "Cài đặt", icon: Settings2 },
];

export default function WorkspaceHeader({
  activeTab, setActiveTab, allowedTabs, darkMode, setDarkMode, onLogout,
}: HeaderProps) {
  return (
    <header className="workspace-header">
      <div className="workspace-width">
        <Brand />
        <nav aria-label="Điều hướng chính">
          {items.filter(item => allowedTabs.includes(item.key)).map(({ key, label, icon: Icon }) => (
            <button key={key} aria-current={activeTab === key ? "page" : undefined} onClick={() => setActiveTab(key)}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
        <div className="flex gap-2">
          <ThemeSwitch darkMode={darkMode} onToggle={() => setDarkMode(prev => !prev)} />
          <button className="icon-button logout-button" onClick={onLogout}><LogOut size={18} /> Đăng xuất</button>
        </div>
      </div>
    </header>
  );
}
