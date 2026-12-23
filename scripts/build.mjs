import { build } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath } from "node:url";

const watch = process.argv.includes("--watch") ? {} : null;
const fromRoot = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const shared = {
  configFile: false,
  build: {
    outDir: fromRoot("dist"),
    // Both builds write to dist, so neither may empty it
    emptyOutDir: false,
    watch,
  },
};

// encodeWebp.ts supplies the WebP encoder binary itself. Drop the URL in the
// codec's fallback loader, or Vite would embed the same file a second time.
const singleWebpBinary = {
  name: "single-webp-binary",
  enforce: "pre",
  transform(code, id) {
    if (!id.endsWith("/webp_enc_simd.js")) return;
    const url = 'new URL("webp_enc_simd.wasm",import.meta.url)';
    if (!code.includes(url)) {
      this.error("WebP codec loader changed, update singleWebpBinary");
    }
    return { code: code.replace(url, 'new URL("about:blank")'), map: null };
  },
};

// UI iframe: Figma loads a single HTML file, so JS and CSS are inlined
await build({
  ...shared,
  root: fromRoot("src/app"),
  plugins: [singleWebpBinary, react(), viteSingleFile()],
  build: {
    ...shared.build,
    rollupOptions: { input: fromRoot("src/app/ui.html") },
  },
});

// Plugin sandbox: one classic script, no DOM and limited syntax support
await build({
  ...shared,
  root: fromRoot("."),
  build: {
    ...shared.build,
    target: "es2017",
    lib: {
      entry: fromRoot("src/plugin/controller.ts"),
      name: "plugin",
      formats: ["iife"],
      fileName: () => "code.js",
    },
  },
});
