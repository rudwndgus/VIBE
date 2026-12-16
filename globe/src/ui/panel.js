import "./style.css";
import { cities } from "../animation/orbit.js";
const icons = {
  spin: [
    "자동 자전",
    "M4 7a9 9 0 0 1 15 0l1 2m0-5v5h-5M20 17a9 9 0 0 1-15 0l-1-2m0 5v-5h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  ],
  replay: ["다시 보기", "M4 10a8 8 0 1 1 1 6M4 4v6h6M10 9v6l5-3Z"],
  reset: [
    "뉴욕으로 시점 초기화",
    "M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  ],
  places: [
    "지역으로 이동",
    "M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  ],
  options: [
    "환경 설정",
    "M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  ],
  hide: [
    "조작 숨기기",
    "M3 3l18 18M8 6Q16 3 22 12l-3 4M5 8l-3 4q6 9 15 6M9 9a4 4 0 0 0 6 6",
  ],
};
export function panel(orbit, u, layout, items, regions, signal) {
  const q = (s) => document.querySelector(s);
  const main = q("main"),
    nav = q("nav"),
    places = q("#places"),
    options = q("#options"),
    spinState = () => q("#spin").setAttribute("aria-pressed", orbit.auto);
  const total = q("#words"),
    langs = q("#languages"),
    caption = q("#caption"),
    stats = q("aside");
  const buttons = [places, options];
  const on = (el, name, fn) => el.addEventListener(name, fn, { signal });
  for (const [id, [title, d]] of Object.entries(icons)) {
    const buttonId = id === "places" || id === "options" ? id + "Btn" : id;
    nav.insertAdjacentHTML(
      "beforeend",
      '<button id="' +
        buttonId +
        '" title="' +
        title +
        '" aria-label="' +
        title +
        '"><svg viewBox="0 0 24 24"><path d="' +
        d +
        '"/></svg></button>',
    );
  }

  for (const [id, [name]] of Object.entries(cities)) {
    places.insertAdjacentHTML(
      "beforeend",
      '<button data-place="' + id + '">' + name + "</button>",
    );
  }
  let target = null;
  function toggle(which) {
    for (const box of buttons) {
      box.hidden = box !== which || !box.hidden;
      q("#" + box.id + "Btn").setAttribute("aria-expanded", !box.hidden);
    }
  }
  function action(id) {
    if (id === "spin") {
      orbit.interrupt();
      orbit.auto = !orbit.auto;
      orbit.hold = 0;
    }
    if (id === "replay") {
      orbit.replay();
      target = null;
    }
    if (id === "reset") {
      orbit.focus("ny", 1);
      target = null;
    }
    if (id === "hide") main.hidden = !main.hidden;
    toggle(id === "placesBtn" ? places : id === "optionsBtn" ? options : null);
    spinState();
  }
  on(nav, "click", (e) => {
    const b = e.target.closest("button");
    if (b) action(b.id);
  });
  on(places, "click", (e) => {
    const key = e.target.dataset.place;
    if (key) {
      prev = -1;
      target = key;
      orbit.focus(key, 24);
      toggle();
    }
  });
  on(options, "input", (e) => {
    const v = e.target;
    if (v.id === "glow") {
      u.glow.value = +v.value / 100;
      v.nextElementSibling.textContent = v.value + "%";
    }
    if (v.id === "speed") {
      orbit.rate = (2.45 * v.value) / 10;
      v.nextElementSibling.textContent = (v.value / 10).toFixed(1) + "×";
    }
    if (v.id === "count") stats.hidden = !v.checked;
  });
  on(window, "keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape") {
      main.hidden = false;
      toggle();
    }
    if (e.code === "Space" && !e.target.closest("button,input")) {
      e.preventDefault();
      action("spin");
    }
    if (e.code === "KeyH") action("hide");
    if (e.code === "KeyR") action("replay");
    if (e.code === "Digit0") action("reset");
  });
  const fmt = new Intl.NumberFormat("en-US");
  // Bin the actual shader arrival times so we only touch the DOM a few times per second.
  const bins = new Uint32Array(100),
    first = new Map(),
    languageBins = new Uint16Array(100);
  for (let i = 0; i < layout.labels.length; i++) {
    const k = i * 6,
      d = layout.data;
    const end =
      1.8 + d[k + 5] * 4.52 + 0.56 * (Math.sin(d[k] * 3 + d[k + 1] * 4) + 1);
    const bin = Math.ceil(end * 10);
    bins[bin]++;
    const name = items[layout.labels[i]].lang;
    first.set(name, Math.min(bin, first.get(name) ?? 99));
  }
  for (const v of first.values()) languageBins[v]++;
  for (let i = 1; i < 100; i++) {
    bins[i] += bins[i - 1];
    languageBins[i] += languageBins[i - 1];
  }
  let last = -1,
    prev = -1;
  const show = q("#label");
  function update() {
    if (main.hidden) return;
    main.classList.toggle("close", orbit.zoom > 1.8);
    const bin = Math.min(99, Math.floor(orbit.time * 10));
    if (bin !== last) {
      last = bin;
      total.textContent = fmt.format(bins[bin]);
      langs.textContent = languageBins[bin];
    }
    if (
      !(show.checked || target) ||
      orbit.journey ||
      !places.hidden ||
      !options.hidden
    ) {
      caption.hidden = true;
      return;
    }
    if (target) {
      const c = cities[target];
      if (
        Math.abs(((orbit.lon - c[1] + 3600 + 180) % 360) - 180) > 0.68 ||
        Math.abs(orbit.lat - c[2]) > 0.68
      )
        target = null;
    }
    if (orbit.time - prev > 0.25 || prev > orbit.time) {
      prev = orbit.time;
      let min = Infinity,
        index = 0;
      const lon = (orbit.lon * Math.PI) / 180,
        lat = (orbit.lat * Math.PI) / 180,
        cos = Math.cos(lat);
      for (let i = 0; i < layout.labels.length; i++) {
        const dx = (layout.data[i * 6] - lon) / (2 * Math.PI);
        const dist =
          ((dx - Math.round(dx)) * 6.283 * cos) ** 2 +
          (layout.data[i * 6 + 1] - lat) ** 2;
        if (dist < min) {
          min = dist;
          index = i;
        }
      }
      const code = layout.labels[index];
      const word =
        items[code === "ko_name" || code === "ko" ? "ko_like" : code];
      caption.hidden = min > 0.0025;
      caption.textContent =
        (target ? cities[target][0] : regions[layout.countries[index]].name) +
        "  ·  " +
        word.lang +
        "  ·  " +
        word.text;
    }
  }
  main.hidden = false;
  spinState();
  toggle();
  return {
    update,
    tap() {
      main.hidden = false;
      toggle();
    },
    manual() {
      target = null;
    },
  };
}
