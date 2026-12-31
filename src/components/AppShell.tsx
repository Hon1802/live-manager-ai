import type { ReactNode } from "react";

export default function AppShell({ darkMode, children }: { darkMode: boolean; children: ReactNode }) {
  return <div className="workspace" data-dark={darkMode}>{children}</div>;
}
