import { build } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { writeFile, mkdir } from "node:fs/promises";

const bundles = await build({
  configFile: false,
  publicDir: false,
  plugins: [react(), tailwindcss()],
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    modulePreload: false,
    rollupOptions: { input: "review.html" },
  },
});
const assets = [bundles].flat().flatMap((result) => result.output);
const html = assets.find((f) => f.fileName === "review.html").source;
const css = assets
  .filter((f) => f.fileName.endsWith(".css"))
  .map((f) => f.source)
  .join("\n");
const chunks = assets.filter((f) => f.type === "chunk");
if (!css || chunks.length !== 1 || /studio-api|@livestream\.test|SHOPEE_PARTNER_KEY/.test(chunks[0].code))
  throw Error("Unexpected dependencies in reviewer build");
const standalone = html
  .replace(/<link[^>]+stylesheet[^>]*>/g, () => "<style>" + css + "</style>")
  .replace(
    /<script[^>]*src=[^>]+><\/script>/,
    () => '<script type="module">' + chunks[0].code.replaceAll("</script", "<\\/script") + "</script>",
  );
if (!standalone.includes(chunks[0].code.slice(0, 64)) || !standalone.includes("<style>"))
  throw Error("Could not inline reviewer app");
await mkdir("dist-review", { recursive: true });
await writeFile("dist-review/Quan-Ly-Live-AI.html", standalone);
