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
  const stride = compact ? 1.25 : 1;
  // Reserve a single mainland row just south of Seoul at both densities.
  const dedication = ["ko_name", "ko_like", "ko"];
  let placed = false;
  for (let i = 0; i < spans.length; i += 4) {
    const lat = spans[i] / 1000,
      start = spans[i + 1] / 1000,
      end = spans[i + 2] / 1000,
      id = spans[i + 3];
    const region = map.regions[id];
    const factor = Math.cos(lat * rad);
    const length = (end - start) * factor;
    const special =
      !placed &&
      region.iso === "KR" &&
      Math.abs(lat - 37.095) < step / 2 &&
      start < 127 &&
      end > 129;
    if (special) placed = true;
    let column = 0;
    let at = 0;
    while (at < length - 0.09) {
      const r = rng();
      const key = special
        ? dedication[column++]
        : regional(region.iso, start + at / factor, lat, r) || lists[id](r);
      const item = items[key];
      const natural =
        Math.max(0.47, Math.min(2.25, item.aspect * step)) *
        stride *
        (0.91 + 0.18 * rng());
      const left = length - at;
      const width = special
        ? length / dedication.length
        : left < natural * 1.38
          ? left
          : natural;
      if (width < 0.16 && at > 0) break;
      const lon = start + (at + width / 2) / factor;
      const latitude = lat + step * (rng() - 0.5) * 0.106;
      const height =
        step *
        (0.83 + rng() * 0.078) *
        (special ? 0.91 : Math.min(1, (1.46 * width) / natural));
      data.push(
        lon * rad,
        latitude * rad,
        width * 0.982 * rad,
        height * rad,
        rng(),
        rng(),
      );
      tiles.push(...item.rect);
      labels.push(key);
      countries.push(id);
      at += width;
    }
  }
  return {
    data: new Float32Array(data),
    tiles: new Float32Array(tiles),
    labels,
    countries,
  };
}
