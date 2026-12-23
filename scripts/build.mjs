import { build } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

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

// Import a codec binary as a gzipped base64 string: `codec.wasm?gzip`
const gzipBinaries = {
  name: "gzip-binaries",
  enforce: "pre",
  async resolveId(source, importer) {
    if (!source.endsWith(".wasm?gzip")) return;
    const file = await this.resolve(source.replace("?gzip", ""), importer);
    return file && `${file.id}?gzip`;
  },
  async load(id) {
    if (!id.endsWith(".wasm?gzip")) return;
    const binary = await readFile(id.replace("?gzip", ""));
    const data = gzipSync(binary, { level: 9 }).toString("base64");
    return `export default "${data}"`;
  },
  // encodeImage.ts supplies the binaries itself. Drop the URL in the codecs'
  // fallback loaders, or Vite would embed the same files a second time.
  transform(code, id) {
    if (!/@jsquash\/.+_enc\w*\.js$/.test(id)) return;
    const url = /new URL\("\w+\.wasm",import\.meta\.url\)/;
    if (!url.test(code)) {
      this.error("Codec loader changed, update gzipBinaries");
    }
    return { code: code.replace(url, 'new URL("about:blank")'), map: null };
  },
};

// UI iframe: Figma loads a single HTML file, so JS and CSS are inlined
await build({
  ...shared,
  root: fromRoot("src/app"),
  plugins: [gzipBinaries, react(), viteSingleFile()],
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
