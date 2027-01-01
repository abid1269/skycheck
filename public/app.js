const server = false;
("use strict");
const $ = (s) => document.querySelector(s),
  root = $("#app"),
  msg = $("#notice");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) => "¥" + Number(n).toLocaleString("en-US");
const day = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const id = () => crypto.randomUUID();
const btn = (title, action, key = "", cls = "") =>
  `<button type="button" data-do="${action}" data-key="${esc(key)}" class="${cls}">${esc(title)}</button>`;
const field = (label, name, value = "", type = "text", attrs = "required") =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs} maxlength="140"></label>`;
const sel = (label, name, items, v) =>
  `<label>${label}<select name="${name}">${items.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
const area = (label, name, v = "") =>
  `<label>${label}<textarea name="${name}" maxlength="1500">${esc(v)}</textarea></label>`;
const form = (key, html, title) =>
  `<form data-form="${key}">${html}<button class="primary">${title}</button></form>`;
const empty = (t) => `<p class="space">${esc(t)}</p>`;
function note(t = "") {
  msg.textContent = t;
}
function download(file, data, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const local = location.pathname.replace(/index.html$/, "");
let state = {},
  rev = 0,
  busy = false;
async function request(data) {
  const r = await fetch(
    "api",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  if (!r.ok)
    throw Error(
      r.status === 409
        ? "This list changed elsewhere. Reload to see the latest version."
        : "Could not save or load. Check the connection and try again.",
    );
  return r.json();
}
async function save(next, message = "") {
  if (server) {
    const result = await request({ state: next, rev });
    rev = result.rev;
  } else localStorage.setItem(local, JSON.stringify(next));
  state = next;
  render();
  note(message);
}
async function run(fn) {
  if (busy) return;
  busy = true;
  note();
  try {
    await fn();
  } catch (e) {
    note(e.message);
  } finally {
    busy = false;
  }
}
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) run(() => action(b.dataset.do, b.dataset.key));
});
root.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const d = Object.fromEntries(new FormData(f));
  for (const k in d) d[k] = d[k].trim();
  if ([...f.querySelectorAll("[required]")].some((i) => !i.value.trim()))
    return note("Please complete the required fields.");
  run(() => submit(f.dataset.form, d));
});
async function boot() {
  try {
    if (server) {
      const obj = await request();
      state = obj.state || {};
      rev = obj.rev;
    } else state = JSON.parse(localStorage.getItem(local) || "{}");
    await render();
  } catch (e) {
    note(e.message);
    root.innerHTML = '<button onclick="location.reload()">Retry</button>';
  }
}
const tokyo = { name: "Tokyo, Japan", latitude: 35.68, longitude: 139.69 };
let city = tokyo,
  places = [],
  fahrenheit = false,
  weather,
  loading = 0;
const text = (c) =>
  c === 0
    ? "Clear"
    : c < 4
      ? "Cloudy"
      : c < 50
        ? "Fog"
        : c < 60
          ? "Drizzle"
          : c < 70
            ? "Rain"
            : c < 80
              ? "Snow"
              : c < 85
                ? "Showers"
                : c < 90
                  ? "Snow showers"
                  : "Thunderstorms";
const temp = (n) =>
  Math.round(fahrenheit ? n * 1.8 + 32 : n) + "°" + (fahrenheit ? "F" : "C");
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error("Weather service unavailable. Please retry.");
  return response.json();
}
function render() {
  city = state.city || tokyo;
  weather = state.weather;
  fahrenheit = !!state.fahrenheit;
  root.innerHTML =
    form(
      "search",
      field("City or town", "city", "", "search"),
      "Find locations",
    ) +
    '<div id="results" class="tools"></div><div id="forecast"></div><p class="space sub">Forecast and location data by <a href="https://open-meteo.com/">Open-Meteo</a>. Times are local to the selected city.</p>';
  display();
  if (!weather || Date.now() - state.stamp > 900000) load(city);
}
function display() {
  $("#forecast").innerHTML =
    `<div class="row"><h2>${esc(city.name)}</h2><div class="tools">${btn("Refresh", "refresh")}${btn(fahrenheit ? "Use °C" : "Use °F", "unit")}</div></div>`;
  if (!weather) return;
  const { current: c, daily: d } = weather;
  $("#forecast").innerHTML +=
    `<div class="panel center"><small>${esc(c.time.replace("T", " "))} · ${Date.now() - state.stamp > 900000 ? "Saved forecast" : "Latest reading"}</small><div class="num">${temp(c.temperature_2m)}</div><h2>${text(c.weather_code)}</h2><p>Feels like ${temp(c.apparent_temperature)} · Wind ${c.wind_speed_10m} km/h · Humidity ${c.relative_humidity_2m}%</p></div><div class="grid space">${d.time.map((t, i) => `<article><small>${esc(t)}</small><h3>${text(d.weather_code[i])}</h3>${temp(d.temperature_2m_min[i])} / ${temp(d.temperature_2m_max[i])}<p>Rain chance ${d.precipitation_probability_max[i] ?? "—"}%</p></article>`).join("")}</div>`;
}
async function load(point) {
  const turn = ++loading;
  note("Getting forecast…");
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: point.latitude,
      longitude: point.longitude,
      current:
        "temperature_2m,wind_speed_10m,weather_code,apparent_temperature,relative_humidity_2m",
      daily:
        "temperature_2m_min,temperature_2m_max,weather_code,precipitation_probability_max",
      timezone: "auto",
      forecast_days: 7,
    });
    const data = await get(url);
    if (turn !== loading) return;
    if (data.current?.temperature_2m == null || !data.daily?.time)
      throw Error("Incomplete forecast");
    await save({ weather: data, city: point, stamp: Date.now(), fahrenheit });
  } catch (e) {
    if (turn === loading)
      note(
        "Could not update " +
          point.name +
          ". Check your connection and retry." +
          (weather ? " Showing the last saved forecast." : ""),
      );
  }
}
async function submit(_, d) {
  const data = await get(
    "https://geocoding-api.open-meteo.com/v1/search?count=6&name=" +
      encodeURIComponent(d.city),
  );
  places = (data.results || []).map((p) => ({
    name: [p.name, p.admin1, p.country].filter(Boolean).join(", "),
    latitude: p.latitude,
    longitude: p.longitude,
  }));
  $("#results").innerHTML =
    places.map((p, i) => btn(p.name, "choose", i)).join("") ||
    "No cities found. Try another spelling.";
}
function action(a, k) {
  if (a === "unit") {
    fahrenheit = !fahrenheit;
    state.fahrenheit = fahrenheit;
    localStorage.setItem(local, JSON.stringify(state));
    return display();
  }
  return load(a === "choose" ? places[k] : city);
}

boot();
