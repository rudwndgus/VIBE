const rad = Math.PI / 180;
// Small art-directed subregions, not official language borders.
export function regional(iso, x, y, r) {
  switch (iso) {
    case "CA":
      if (x > -79 && x < -59 && y > 45 && y < 61) return r < 0.84 ? "fr" : "en";
      break;
    case "US":
      if (y < 23 && x < -150) return r < 0.55 ? "haw" : "en";
      if (y < 34 && x < -98 && r < 0.32) return "es";
      break;
    case "IN":
      if (x > 89) return r < 0.7 ? "as" : "bn";
      if (y < 13 && x < 77) return "ml";
      if (y < 13.6) return "ta";
      if (y < 18 && x < 77) return "kn";
      if (y < 19 && x < 85) return "te";
      if (x > 86 && y < 27) return "bn";
      if (y < 22 && x > 82) return "or";
      if (y < 22 && x < 81) return "mr";
      if (x < 74 && y < 25) return "gu";
      if (x < 77 && y > 29 && y < 33) return "pa";
      break;
    case "ES":
      if (x > 0 && y > 40) return "ca";
      if (x < -7 && y > 42) return "gl";
      if (y > 42.4 && x > -3.5 && x < -1.6) return "eu";
      break;
    case "ID":
      if (y < -5.8 && x > 105 && x < 114 && r < 0.68)
        return x < 108 ? "su" : "jv";
      break;
    case "RU":
      if (y > 54 && y < 57 && x > 48 && x < 54 && r < 0.55) return "tt";
      break;
    case "GB":
      if (y > 51.4 && y < 53.5 && x < -3.2 && r < 0.48) return "cy";
      break;
    case "FR":
      if (x < -2.5 && y > 47 && r < 0.28) return "br";
      if (x > 8 && y < 43) return "co";
      break;
  }
}
export function plan(map, items, compact = false) {
  let state = 57791;
  function rng() {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  }
  const lists = map.regions.map(({ langs }) => {
    let sum = 0;
    const entries = Object.entries(langs).map(([code, weight]) => ({
      code,
      limit: (sum += weight),
    }));
    return (r) => entries.find((o) => r * sum < o.limit).code;
  });
  const data = [],
    tiles = [],
    labels = [],
    countries = [],
    { step, spans } = map;
  // Allocate 1.5 times the original desktop/mobile budgets across actual land.
  // Reserve one slot per coastal segment, then distribute the rest by width.
  const target = compact ? 35690 : 43328;
  const widths = map.regions.map(({ langs }) => {
    let weight = 0,
      width = 0;
    for (const [code, n] of Object.entries(langs)) {
      weight += n;
      width += n * Math.max(1.9, Math.min(6.1, items[code].aspect));
    }
    return (step * width) / weight;
  });
  const rows = [];
  let total = 0;
  for (let i = 0; i < spans.length; i += 4) {
    const lat = spans[i] / 1000,
      start = spans[i + 1] / 1000,
      end = spans[i + 2] / 1000,
      id = spans[i + 3];
    const factor = Math.cos(lat * rad);
    const length = (end - start) * factor;
    const weight = Math.max(0, length / widths[id] - 0.82);
    total += weight;
    rows.push({ lat, start, id, factor, length, weight });
  }
  let cumulative = 0,
    allocated = 0,
    hidden = -1,
    best = Infinity;
  const remaining = target - rows.length;
  for (const { lat, start, id, factor, length, weight } of rows) {
    cumulative += weight;
    const extra = Math.round((remaining * cumulative) / total);
    const count = 1 + extra - allocated;
    allocated = extra;
    const region = map.regions[id];
    const cells = [];
    let sum = 0;
    for (let j = 0; j < count; j++) {
      const r = rng();
      const key =
        regional(
          region.iso,
          start + (length * (j + 0.5)) / count / factor,
          lat,
          r,
        ) || lists[id](r);
      const natural =
        Math.max(1.9, Math.min(6.1, items[key].aspect)) *
        step *
        (0.96 + 0.08 * rng());
      cells.push({ key, natural });
      sum += natural;
    }
    let at = 0;
    for (const { key, natural } of cells) {
      const width = (length * natural) / sum;
      const lon = start + (at + width / 2) / factor;
      const latitude = lat + step * (rng() - 0.5) * 0.06;
      const height =
        step * (0.945 + rng() * 0.045) * Math.min(1, (1.42 * width) / natural);
      if (
        region.iso === "KR" &&
        key === "ko_like" &&
        count >= 3 &&
        at > 0 &&
        at + width < length - 0.01
      ) {
        const score = (latitude - 36.1) ** 2 + (lon - 128.1) ** 2;
        if (score < best) {
          best = score;
          hidden = labels.length;
        }
      }
      data.push(
        lon * rad,
        latitude * rad,
        width * 0.995 * rad,
        height * rad,
        rng(),
        rng(),
      );
      tiles.push(...items[key].rect);
      labels.push(key);
      countries.push(id);
      at += width;
    }
  }
  // Substitute ordinary cells without changing layout or highlighting either.
  if (hidden < 0) throw Error("Missing Korean mainland cell");
  let distant = -1;
  for (let i = 1; i < labels.length - 1; i++) {
    if (map.regions[countries[i]].iso !== "KP" || labels[i] !== "ko_like")
      continue;
    const y = data[i * 6 + 1];
    if (
      Math.abs(y - data[(i - 1) * 6 + 1]) > step * rad * 0.1 ||
      Math.abs(y - data[(i + 1) * 6 + 1]) > step * rad * 0.1 ||
      labels[i - 1] !== "ko_like" ||
      labels[i + 1] !== "ko_like"
    )
      continue;
    if (distant < 0 || y > data[distant * 6 + 1]) distant = i;
  }
  if (distant < 0) throw Error("Missing second Korean mainland cell");
  for (const [i, code] of [
    [hidden, "ko_name"],
    [distant, "ko"],
  ]) {
    labels[i] = code;
    tiles.splice(i * 4, 4, ...items[code].rect);
  }
  return {
    data: new Float32Array(data),
    tiles: new Float32Array(tiles),
    labels,
    countries,
  };
}
