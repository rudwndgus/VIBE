import { createRequire } from "node:module";
import { feature } from "topojson-client";
const read = createRequire(import.meta.url);
const topology = read("world-atlas/countries-50m.json");
const codes = read("cldr-core/supplemental/codeMappings.json").supplemental
  .codeMappings;
const info = read("cldr-core/supplemental/territoryInfo.json").supplemental
  .territoryInfo;
const words = read("../src/data/languages.json");
const byNumber = new Map(
  Object.keys(codes)
    .filter((k) => codes[k]._numeric && k.length === 2 && info[k])
    .map((k) => [codes[k]._numeric, k]),
);
const extras = {
  Somaliland: "SO",
  "N. Cyprus": "TR",
  Kosovo: "XK",
  "Indian Ocean Ter.": "AU",
  "Siachen Glacier": "IN",
};
const ids = new Set(words.map((w) => w.code));
const alias = {
  nb: "no",
  nn: "no",
  tl: "fil",
  zh_Hans: "zh",
  yue_Hant: "zh_Hant",
  sr_Latn: "sr",
  ckb: "ku",
};
const custom = read("../src/data/regions.json");
function mix(iso) {
  if (custom[iso]) return custom[iso];
  const candidates = new Map();
  for (const [code, stats] of Object.entries(
    info[iso]?.languagePopulation || {},
  )) {
    const id = alias[code] || code;
    const share =
      Number(stats._populationPercent) * (stats._officialStatus ? 1 : 0.18);
    if (ids.has(id) && share >= 2)
      candidates.set(id, Math.max(candidates.get(id) || 0, share));
  }
  const top = [...candidates].sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (!top.length) return null;
  return Object.fromEntries(
    top.map(([id, n]) => [id, Math.round(n ** 0.77 * 10)]),
  );
}

// Scan polygon rings at the same latitudes used for text rows. Even/odd pairing
// preserves inland holes without shipping all the polygon vertices to a phone.
export function land(step = 0.29) {
  const regions = [],
    spans = [],
    missing = [];
  const rows = Math.ceil(180 / step);
  for (const f of feature(topology, topology.objects.countries).features) {
    const iso = byNumber.get(f.id) || extras[f.properties.name];
    if (iso === "AQ" || f.id === "334") continue;
    const langs = mix(iso);
    if (!langs) {
      missing.push([iso, f.properties.name]);
      continue;
    }
    const idx = regions.length;
    regions.push({ iso, name: f.properties.name, langs });
    const polygons =
      f.geometry.type === "Polygon"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates;
    for (const polygon of polygons) {
      const hits = new Map();
      for (const ring of polygon) {
        let offset = 0;
        for (let j = 1; j < ring.length; j++) {
          const [x0, y] = ring[j - 1],
            [x1, yy] = ring[j];
          const x = x0 + offset;
          if (Math.abs(x1 - x0) > 180) offset -= 360 * Math.sign(x1 - x0);
          const xx = x1 + offset;
          const begin = Math.ceil((90 + Math.min(y, yy)) / step - 0.5);
          const end = Math.ceil((90 + Math.max(y, yy)) / step - 0.5);
          for (let row = begin; row < Math.min(rows, end); row++) {
            const lat = (row + 0.5) * step - 90;
            if (!hits.has(row)) hits.set(row, []);
            hits.get(row).push(x + ((xx - x) * (lat - y)) / (yy - y));
          }
        }
      }
      for (const [row, edges] of hits) {
        edges.sort((a, b) => a - b);
        for (let k = 0; k + 1 < edges.length; k += 2) {
          const y = (row + 0.5) * step - 90;
          if ((edges[k + 1] - edges[k]) * Math.cos((y * Math.PI) / 180) < 0.095)
            continue;
          // Keep the crossing short and split it at the international date line.
          const shift = 360 * Math.floor((edges[k] + 180) / 360);
          const a = edges[k] - shift,
            b = edges[k + 1] - shift;
          spans.push(
            Math.round(y * 1000),
            Math.round(a * 1000),
            Math.round(Math.min(180, b) * 1000),
            idx,
          );
          if (b > 180)
            spans.push(
              Math.round(y * 1000),
              -180000,
              Math.round((b - 360) * 1000),
              idx,
            );
        }
      }
    }
  }
  return { step, spans, regions, missing };
}
