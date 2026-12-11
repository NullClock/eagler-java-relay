import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const result = await build({
  entryPoints: [fileURLToPath(new URL("ui/panel.jsx", root))],
  bundle: true, minify: true, write: false, format: "iife", target: ["es2020"],
  define: { "process.env.NODE_ENV": '"production"' }, legalComments: "inline",
});
const css = await readFile(new URL("ui/panel.css", root), "utf8");
const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
await writeFile(new URL("src/panel.html", root), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#101211"><title>Relay — connection dashboard</title><style>${css}</style></head>
<body><div id="root"></div><noscript>Enable JavaScript to test your relay and generate tokens.</noscript><script>${js}</script></body></html>`);
console.log("Built relay website.");
