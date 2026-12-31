export type SetupPageProps = {
  darkMode: boolean;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  addLog: (action: string, detail: string) => void;
};
