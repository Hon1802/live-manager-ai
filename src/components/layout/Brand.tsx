import { AudioLines, MoonStar, Sun } from "lucide-react";

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? "brand brand-large" : "brand"}>
      <span className="brand-logo"><AudioLines/></span>
      <span>Hệ thống quản lý Live AI</span>
    </span>
  );
}

export function ThemeSwitch({ darkMode, onToggle }: { darkMode: boolean; onToggle: () => void }) {
  const Icon = darkMode ? Sun : MoonStar;
  return (
    <button type="button" className="icon-button" title={darkMode ? "Giao diện sáng" : "Giao diện tối"} onClick={onToggle}>
      <Icon size={19} />
    </button>
  );
}
