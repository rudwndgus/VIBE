import * as T from "three";
import fonts from "../../public/fonts/manifest.json";
import languages from "../data/languages.json";

export async function atlas() {
  const stacks = {};
  const files = [
    ...fonts,
    { family: "like-kr", key: "like", file: "korean-phrases.ttf" },
  ];
  await Promise.all(
    files.map(async ({ family, key, file }) => {
      const face = new FontFace(family, "url(./fonts/" + file + ")", {
        weight: "600",
      });
      document.fonts.add(await face.load());
      (stacks[key] ??= []).push('"' + family + '"');
    }),
  );
  // Rasterize complete phrases, preserving shaping, ligatures and reading order.
  const c = document.createElement("canvas");
  c.width = 4096;
  c.height = 2048;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const items = {};
  let x = 0,
    y = 0;
  const row = 96;
  for (const w of languages) {
    const font = stacks[w.font].sort().join(",") + ",serif";
    ctx.direction = w.rtl ? "rtl" : "ltr";
    ctx.font = "600 64px " + font;
    let m = ctx.measureText(w.text);
    const size = Math.floor(
      Math.min(
        80,
        (64 * 68) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
        (64 * 880) / m.width,
      ),
    );
    ctx.font = "600 " + size + "px " + font;
    m = ctx.measureText(w.text);
    const width =
      Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 24;
    if (x + width > c.width) {
      x = 0;
      y += row;
    }
    if (y + row > c.height) throw Error("Glyph atlas overflow");
    ctx.save();
    ctx.translate(x + 12 + m.actualBoundingBoxLeft, y + row / 2);
    if (w.font === "latin") ctx.transform(1, 0, -0.11, 1, 0, 0);
    ctx.fillText(
      w.text,
      0,
      (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    );
    ctx.restore();
    items[w.code] = {
      ...w,
      aspect: width / row,
      rect: [
        x / c.width,
        1 - (y + row) / c.height,
        width / c.width,
        row / c.height,
      ],
    };
    x += width;
  }
  const texture = new T.CanvasTexture(c);
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.anisotropy = 1;
  return { items, texture };
}
