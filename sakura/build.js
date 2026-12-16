import { build, context } from "esbuild";
import { mkdir, copyFile } from "node:fs/promises";
const dev = process.argv.includes("--dev");
const dir = dev ? ".dev" : "../docs/sakura";
await mkdir(dir, { recursive: true });
const opts = {
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: !dev,
  outfile: dir + "/art.js",
  plugins: [
    {
      name: "static",
      setup(b) {
        b.onStart(async () => {
          await copyFile("index.html", dir + "/index.html");
          await copyFile(
            "node_modules/three/LICENSE",
            dir + "/three-LICENSE.txt",
          );
        });
        b.onEnd((r) => {
          if (!r.errors.length) console.log("Sakura built in " + dir);
        });
      },
    },
  ],
};
if (dev) {
  const ctx = await context(opts);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: dir, host: "127.0.0.1" });
  console.log("http://127.0.0.1:" + port);
} else await build(opts);
