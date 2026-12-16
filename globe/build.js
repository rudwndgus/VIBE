import { mkdir, cp, copyFile, writeFile } from "node:fs/promises";
import { build, context } from "esbuild";
import { land } from "./tools/map.js";
const dev = process.argv.includes("--dev");
const dir = dev ? ".dev" : "../docs/globe";
await mkdir(dir, { recursive: true });
const map = land();
if (map.missing.length) console.log("Unassigned:", map.missing);
await cp("public", dir, { recursive: true });
await copyFile("index.html", dir + "/index.html");
await writeFile(dir + "/land.json", JSON.stringify(map));
const opts = {
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: !dev,
  outfile: dir + "/globe.js",
  logLevel: "info",
};
if (dev) {
  const ctx = await context(opts);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: dir, host: "127.0.0.1" });
  console.log("http://127.0.0.1:" + port);
} else await build(opts);
