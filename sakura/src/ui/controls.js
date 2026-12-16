import "./style.css";
import { defaults } from "../environment/climate.js";
const icons = {
  clear:
    "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
  rain: "M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11.5 1A3.6 3.6 0 1 1 18 14H6m2 3-1 3m6-3-1 4m6-4-1 3",
  snow: "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4m10 12-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1",
  fog: "M4 5h11M2 10h7m4 0h9M4 15h12m3 0h2M8 20h10",
  wind: "M2 8h11a3 3 0 1 0-3-3M3 12h16a2.5 2.5 0 1 0-2-4M5 16h8a3 3 0 1 1-3 3",
  storm: "M14 2 4 14h7l-1 8 10-13h-7z",
  dawn: "M2 17h20M6 21h12M7 17a5 5 0 0 1 10 0M12 9V2M9 5l3-3 3 3",
  morning: "M2 18h20M6 18a6 6 0 0 1 12 0M12 4v4M3 9l3 3M21 9l-3 3",
  sunset: "M2 17h20M6 21h12M7 17a5 5 0 0 1 10 0M12 2v7M9 6l3 3 3-3",
  night: "M20 15A9 9 0 0 1 9 3a9.2 9.2 0 1 0 11 12Z",
  nature: "M4 21 16 9M6 19C1 5 15 7 20 3c1 11-3 19-14 16Z",
  pause: "M9 5v14M15 5v14",
  play: "M7 4v16l13-8Z",
  replay: "M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6",
  hide: "M3 3l18 18M8 6Q16 3 22 12l-3 4M5 8l-3 4q6 9 15 6M9 9a4 4 0 0 0 6 6",
  reset: "M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6M12 8v4l3 1",
};
icons.day = "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2";
const weather = {
  clear: "맑음",
  rain: "비",
  snow: "눈",
  fog: "안개",
  wind: "바람",
  storm: "천둥·번개",
};
const time = {
  dawn: "새벽",
  morning: "아침",
  day: "낮",
  sunset: "노을",
  night: "밤",
};
const svg = (id) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  icons[id] +
  '"/></svg>';
export function controls(s, api, signal) {
  const main = document.querySelector("main"),
    nav = document.querySelector("nav"),
    panel = document.querySelector("section");
  const on = (o, e, f) => o.addEventListener(e, f, { signal });
  const button = (id, label, icon) =>
    '<button type="button" data-id="' +
    id +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    svg(icon) +
    "</button>";
  nav.innerHTML =
    button("play", "일시정지", "pause") +
    button("replay", "다시 보기", "replay") +
    "<i></i>" +
    button("weather", "날씨", s.weather) +
    button("time", "시간대", s.time) +
    button("nature", "생명체", "nature") +
    "<i></i>" +
    button("reset", "환경 초기화", "reset") +
    button("hide", "화면 조작 숨기기", "hide");
  const find = (id) => nav.querySelector('[data-id="' + id + '"]');
  let open = "",
    startX,
    startY;
  function render() {
    panel.hidden = !open;
    for (const id of ["weather", "time", "nature"]) {
      const b = find(id);
      b.setAttribute("aria-expanded", open === id);
      if (id !== "nature") {
        b.title =
          id === "time"
            ? "시간대 · " + time[s.time]
            : "날씨 · " + weather[s.weather];
        b.setAttribute("aria-label", b.title);
      }
      if (id !== "nature") b.innerHTML = svg(s[id]);
    }
    panel.innerHTML = "";
    if (!open) return;
    if (open === "nature") {
      for (const [id, label] of Object.entries({
        birds: "새",
        butterflies: "나비",
        flies: "반딧불이",
      })) {
        panel.insertAdjacentHTML(
          "beforeend",
          "<label>" +
            label +
            '<input type="checkbox" name="' +
            id +
            '" ' +
            (s[id] ? "checked" : "") +
            "></label>",
        );
      }
      return;
    }
    const group = open === "weather" ? weather : time;
    const row = document.createElement("div");
    for (const [key, text] of Object.entries(group)) {
      row.insertAdjacentHTML("beforeend", button(key, text, key));
      row.lastChild.insertAdjacentHTML(
        "beforeend",
        "<span>" + text + "</span>",
      );
      row.lastChild.setAttribute("aria-pressed", s[open] === key);
    }
    panel.append(row);
    if (open === "weather") {
      for (const [key, text] of Object.entries({
        strength: "날씨 강도",
        wind: "바람 세기",
        direction: "풍향",
      })) {
        const angle = key === "direction";
        panel.insertAdjacentHTML(
          "beforeend",
          "<label>" +
            text +
            '<input type="range" name="' +
            key +
            '" min="0" max="' +
            (angle ? 360 : 100) +
            '" value="' +
            s[key] +
            '"><output>' +
            s[key] +
            (angle ? "°" : "%") +
            "</output></label>",
        );
      }
    }
  }
  function hide() {
    open = "";
    render();
    main.hidden = !main.hidden;
  }
  function act(id) {
    if (id === "play") {
      const paused = api.toggle();
      const b = find("play");
      b.innerHTML = svg(paused ? "play" : "pause");
      b.title = paused ? "재생" : "일시정지";
      b.setAttribute("aria-label", b.title);
    } else if (id === "replay") {
      if (api.paused()) act("play");
      api.replay();
    } else if (id === "hide") hide();
    else if (id === "reset") {
      Object.assign(s, defaults);
      open = "";
      api.reset();
    } else if (["nature", "weather", "time"].includes(id))
      open = open === id ? "" : id;
    else if (open) {
      s[open] = id;
    }
    render();
  }
  on(main, "click", (e) => {
    const b = e.target.closest("button");
    if (b) act(b.dataset.id);
  });
  on(panel, "input", (e) => {
    const el = e.target;
    if (el.type === "range") {
      s[el.name] = el.valueAsNumber;
      el.nextSibling.textContent =
        el.value + (el.name === "direction" ? "°" : "%");
    } else s[el.name] = el.checked;
  });
  const canvas = document.querySelector("canvas");
  on(canvas, "pointerdown", (e) => {
    startX = e.clientX;
    startY = e.clientY;
    if (open) {
      open = "";
      render();
    }
  });
  on(canvas, "pointerup", (e) => {
    if (main.hidden && Math.hypot(e.clientX - startX, e.clientY - startY) < 6)
      hide();
  });
  on(window, "keydown", (e) => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "Escape") {
      main.hidden = false;
      open = "";
      render();
    }
    if (e.code === "KeyH") hide();
    if (e.code === "KeyR") act("replay");
    if (e.code === "Space" && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      act("play");
    }
  });
  main.hidden = false;
  render();
}
