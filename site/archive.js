const I18N = {
  fr: {
    brand: "Extrêmes de température · Antarctique",
    eyebrow: "Outil de suivi · réanalyse ERA5",
    title: "Températures extrêmes en Antarctique",
    lead: "Les épisodes où la température à 2 m de la réanalyse ERA5 a dépassé le {top} percentile de la climatologie ERA5 1991–2020 pendant au moins 48 h, au sud de 60°S, depuis le 1er octobre 2026.",
    tab_forecast: "Prévision", tab_archive: "Archive", tab_method: "Méthode",
    list_label: "Archive ERA5", list_title: "Épisodes chauds depuis octobre 2026",
    info: "ERA5 du {first} au {last} · {n} · mis à jour le {gen}",
    events_n: (n) => `${n} événement${n > 1 ? "s" : ""}`,
    version_final: "Version définitive d'ERA5 jusqu'au {d}, version provisoire ERA5T ensuite (remplacée environ 3 mois après chaque mois).",
    version_t: "Version provisoire ERA5T, remplacée par la version définitive environ 3 mois après chaque mois.",
    noData: "L'archive n'est pas encore disponible.",
    noEvents: "Aucun épisode n'a atteint le {top} percentile sur la période.",
    ongoing: "en cours", max: "max",
    start: "Début", end: "Fin", duration: "Durée", level: "Niveau maximal",
    area: "Surface au pic", stations: "Stations", none: "aucune",
    outside: "hors événement",
    charts: "Stations dans l'événement",
    key_obs: "observé (GHCNh)", key_era5: "ERA5 T2m au point de grille", key_thr: "seuils {pmin} à {top}", key_inside: "point de grille dans l'événement",
    chart_note: "Une station est un point, avec sa propre altitude ; le point de grille ERA5 couvre une maille de 0,5°. Un écart de quelques degrés est normal.",
    layer_all: "Les trois", download_image: "Télécharger l'image",
    legend_label: "Légende", legend_title: "Lecture des cartes", method_more: "Méthode détaillée →",
    legend: [
      "Cliquer sur un événement pour afficher sa carte et son curseur, qui couvre l'événement avec un jour avant et un jour après.",
      "Couleurs : écart de la température ERA5 à la médiane ERA5 1991–2020 du même point, de la même date (±{hw} j) et de la même heure UTC.",
      "{swatches} : seuil dépassé pendant au moins 48 h (8 pas de 6 h consécutifs), au sud de 60°S seulement.",
      "Cercle en tirets : 60°S. Cercle bleu : station dont le graphique est affiché sous la carte.",
      "Traits noirs : isobares tous les 4 hPa. Tirets verts : isotherme 0 °C.",
      "Un événement regroupe les pixels au-dessus du {pmin} pendant au moins 48 h qui se touchent et se suivent dans le temps. Seuls les événements où au moins un pixel tient le {top} pendant 48 h sont listés. Les autres zones colorées au même moment appartiennent à d'autres événements.",
    ],
    footer: "Réanalyse ERA5, Copernicus Climate Change Service (version provisoire ERA5T pour les mois récents). Inspiré du site « Rivières atmosphériques en Antarctique » de Niels Dutrievoz.",
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    mon: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    d: "j", locale: "fr-FR", west: "O",
  },
  en: {
    brand: "Temperature extremes · Antarctica",
    eyebrow: "Monitoring tool · ERA5 reanalysis",
    title: "Temperature extremes in Antarctica",
    lead: "Episodes when ERA5 2 m temperature exceeded the {top} percentile of the ERA5 1991–2020 climatology for at least 48 h, south of 60°S, since 1 October 2026.",
    tab_forecast: "Forecast", tab_archive: "Archive", tab_method: "Method",
    list_label: "ERA5 archive", list_title: "Warm episodes since October 2026",
    info: "ERA5 from {first} to {last} · {n} · updated {gen}",
    events_n: (n) => `${n} event${n > 1 ? "s" : ""}`,
    version_final: "Final ERA5 up to {d}, preliminary ERA5T afterwards (replaced about 3 months after each month).",
    version_t: "Preliminary ERA5T, replaced by the final version about 3 months after each month.",
    noData: "The archive is not available yet.",
    noEvents: "No episode reached the {top} percentile over the period.",
    ongoing: "ongoing", max: "max",
    start: "Start", end: "End", duration: "Duration", level: "Highest level",
    area: "Area at peak", stations: "Stations", none: "none",
    outside: "outside the event",
    charts: "Stations in the event",
    key_obs: "observed (GHCNh)", key_era5: "ERA5 T2m at the grid point", key_thr: "{pmin} to {top} thresholds", key_inside: "grid point in the event",
    chart_note: "A station is a point with its own elevation; the ERA5 grid point covers a 0.5° cell. A difference of a few degrees is normal.",
    layer_all: "All three", download_image: "Download image",
    legend_label: "Legend", legend_title: "Reading the maps", method_more: "Detailed method →",
    legend: [
      "Click an event to show its map and slider, which covers the event with one day before and after.",
      "Colours: departure of ERA5 temperature from the ERA5 1991–2020 median at the same point, date (±{hw} d) and UTC hour.",
      "{swatches}: threshold exceeded for at least 48 h (8 consecutive 6-h steps), south of 60°S only.",
      "Dashed circle: 60°S. Blue circle: station whose chart is shown below the map.",
      "Black lines: isobars every 4 hPa. Green dashes: 0 °C isotherm.",
      "An event groups the grid points above the {pmin} for at least 48 h that touch each other and follow each other in time. Only events in which at least one grid point holds the {top} for 48 h are listed. Other coloured areas at the same time belong to other events.",
    ],
    footer: "ERA5 reanalysis, Copernicus Climate Change Service (preliminary ERA5T for recent months). Inspired by Niels Dutrievoz's “Atmospheric rivers in Antarctica” site.",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    d: "d", locale: "en-GB", west: "W",
  },
};
const SWATCH = { k1: "var(--c1)", k2: "var(--c2)", k3: "var(--c3)" };
const STEP_MS = 6 * 3600 * 1000;
const $ = (id) => document.getElementById(id);
const state = { lang: "fr", layer: "all", event: null, i: 0, frames: [], timer: null, xOf: null };
let data = null;

function readUrl() {
  const q = new URLSearchParams(location.search);
  state.lang = q.get("lang") === "en" ? "en" : "fr";
  state.layer = ["k1", "k2", "k3", "all"].includes(q.get("layer")) ? q.get("layer") : "all";
  state.event = q.get("event");
}

function writeUrl() {
  const q = new URLSearchParams({ lang: state.lang, layer: state.layer });
  if (state.event) q.set("event", state.event);
  history.replaceState(null, "", `?${q}`);
  $("tab-forecast").href = `index.html?lang=${state.lang}`;
  $("tab-archive").href = `archive.html?lang=${state.lang}`;
  $("tab-method").href = `method.html?lang=${state.lang}`;
  $("method-detail-link").href = `method.html?lang=${state.lang}`;
}

function L() { return I18N[state.lang]; }

function percentiles() { return (data && data.percentiles) || [99, 99.5, 100]; }

function pct(p) { return state.lang === "fr" ? `${String(p).replace(".", ",")}e` : `${p}th`; }

function pctList() {
  const s = percentiles().map(pct);
  return `${s.slice(0, -1).join(", ")} ${state.lang === "fr" ? "et" : "and"} ${s[s.length - 1]}`;
}

function swatches() {
  return percentiles().map((p, i) => `<span class='swatch' style='background:var(--c${i + 1})'></span> ≥ ${pct(p)}`).join(" · ");
}

function sub(s) {
  const top = percentiles()[((data && data.min_level) || 3) - 1];
  return s.replace("{p}", pctList()).replace("{pmin}", pct(percentiles()[0])).replace("{top}", pct(top)).replace("{hw}", (data && data.half_window) || 10);
}

function t(key) {
  const v = L()[key];
  return typeof v === "string" ? sub(v) : v;
}

function fill(s, values) { return Object.entries(values).reduce((a, [k, v]) => a.replace(`{${k}}`, v), s); }

function pad(n) { return String(n).padStart(2, "0"); }

function short(d) { return `${d.getUTCDate()} ${L().mon[d.getUTCMonth()]} ${pad(d.getUTCHours())} UTC`; }

function full(d) {
  return state.lang === "fr" ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())} UTC`
    : `${d.getUTCDate()} ${L().mon[d.getUTCMonth()]} ${d.getUTCFullYear()} ${pad(d.getUTCHours())} UTC`;
}

function day(d) {
  return state.lang === "fr" ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
    : `${d.getUTCDate()} ${L().mon[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function duration(h) {
  const d = Math.floor(h / 24), r = h % 24;
  return d ? `${d} ${L().d}${r ? ` ${r} h` : ""}` : `${r} h`;
}

function num(x, digits) { return x.toLocaleString(L().locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }); }

function area(a) { return `${num(a, 0)} km²`; }

function coord(lat, lon) { return `${num(Math.abs(lat), 2)}°S ${num(Math.abs(lon), 2)}°${lon < 0 ? L().west : "E"}`; }

function stem(d) { return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}`; }

function framesOf(e) {
  const out = [];
  for (let ms = Date.parse(e.window[0]); ms <= Date.parse(e.window[1]); ms += STEP_MS) out.push(new Date(ms));
  return out;
}

function eventById(id) { return data && data.events.find((e) => e.id === id); }

function frame() { return state.frames[state.i]; }

function mapUrl() { return `archive/maps/${state.lang}/t2m/${stem(frame())}.png`; }

function layerUrl() { return `archive/maps/layers/t2m/${state.layer}/${stem(frame())}.png`; }

function applyLang() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === state.lang));
  $("legend").innerHTML = t("legend").map((l) => `<li>${sub(l).replace("{swatches}", swatches())}</li>`).join("");
}

function badges(e) {
  const live = e.ongoing ? `<span class="badge live">${t("ongoing")}</span>` : "";
  const names = e.stations.map((s) => s.name);
  const st = names.slice(0, 3).map((n) => `<span class="badge st">${n}</span>`).join("") + (names.length > 3 ? `<span class="badge st">+${names.length - 3}</span>` : "");
  return `${live}<span class="badge k${e.level}">${t("max")} ${pct(percentiles()[e.level - 1])}</span>${st}`;
}

function row(e) {
  return `<div class="event" id="ev-${e.id}">
    <button class="ev-head" data-event="${e.id}" aria-expanded="false">
      <span class="ev-dates">${short(new Date(e.start))} → ${short(new Date(e.end))}</span>
      <span class="ev-meta">${duration(e.hours)} · ${area(e.area)}</span>
      ${badges(e)}<span class="ev-chev" aria-hidden="true">▾</span>
    </button>
    <div class="ev-body"></div>
  </div>`;
}

function buildList() {
  $("viewer-home").appendChild($("viewer"));
  if (!data) { $("events").innerHTML = ""; return; }
  if (!data.events.length) { $("events").innerHTML = `<p class="small">${t("noEvents")}</p>`; return; }
  let html = "", current = "";
  data.events.forEach((e) => {
    const d = new Date(e.start), key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (key !== current) { html += `<h3 class="month">${L().months[d.getUTCMonth()]} ${d.getUTCFullYear()}</h3>`; current = key; }
    html += row(e);
  });
  $("events").innerHTML = html;
}

function buildInfo() {
  if (!data) { $("info").textContent = t("noData"); $("version").textContent = ""; return; }
  $("info").textContent = fill(t("info"), {
    first: day(new Date(data.first)), last: full(new Date(data.last)),
    n: L().events_n(data.events.length), gen: full(new Date(data.generated)),
  });
  const fin = data.final_until && data.final_until >= data.first.slice(0, 10) ? data.final_until : null;
  $("version").textContent = fin ? fill(t("version_final"), { d: day(new Date(`${fin}T00:00Z`)) }) : t("version_t");
}

function buildPicker() {
  $("layer-picker").innerHTML = data.layers
    .map((l) => `<button data-layer="${l}" aria-pressed="${l === state.layer}">${SWATCH[l] ? `<span class="swatch" style="background:${SWATCH[l]}"></span>` : ""}${l === "all" ? t("layer_all") : "≥ " + pct(percentiles()[data.layers.indexOf(l)])}</button>`).join("");
}

function buildCard(e) {
  const items = [
    [t("start"), full(new Date(e.start))],
    [t("end"), `${full(new Date(e.end))}${e.ongoing ? ` (${t("ongoing")})` : ""}`],
    [t("duration"), duration(e.hours)],
    [t("level"), `≥ ${pct(percentiles()[e.level - 1])}`],
    [t("area"), area(e.area)],
    [t("stations"), e.stations.length ? e.stations.map((x) => x.name).join(", ") : t("none")],
  ];
  $("card").innerHTML = items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
}

function stationMarks(e) {
  const [w, h] = data.size, s = w / 1200, groups = [];
  e.stations.forEach((st) => {
    const x = st.xy[0] * w, y = st.xy[1] * h;
    const g = groups.find((g) => Math.hypot(g.x - x, g.y - y) < 15 * s);
    if (g) g.list.push(st); else groups.push({ x, y, list: [st] });
  });
  return groups.map(({ x, y, list }) => {
    const named = list.filter((st) => !st.on_map);
    const label = named.length ? named[0].name + (named.length > 1 ? ` +${named.length - 1}` : "") : "";
    const left = x > 0.72 * w;
    return `<circle cx="${x}" cy="${y}" r="${10 * s}" fill="none" stroke="#fff" stroke-width="${7 * s}"/>
      <circle cx="${x}" cy="${y}" r="${10 * s}" fill="none" stroke="#1f4e8c" stroke-width="${3.5 * s}"/>
      <circle cx="${x}" cy="${y}" r="${3.5 * s}" fill="#1f4e8c"/>
      ${label ? `<text x="${x + (left ? -16 : 16) * s}" y="${y + 6 * s}" text-anchor="${left ? "end" : "start"}" font-family="Inter, sans-serif" font-size="${19 * s}" font-weight="700" fill="#1f4e8c" stroke="#fff" stroke-width="${5 * s}" paint-order="stroke">${label}</text>` : ""}`;
  }).join("");
}

function drawOverlay(e) {
  const [w, h] = data.size, s = w / 1200;
  $("overlay").setAttribute("viewBox", `0 0 ${w} ${h}`);
  $("overlay").innerHTML = `<circle cx="${data.pole[0] * w}" cy="${data.pole[1] * h}" r="${data.r60 * w}" fill="none" stroke="#0f1e2e" stroke-width="${2 * s}" stroke-dasharray="${10 * s} ${8 * s}" opacity=".7"/>${stationMarks(e)}`;
}

function ticks(lo, hi) {
  const step = [1, 2, 5, 10].find((s) => (hi - lo) / s <= 6) || 20;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return out;
}

function chart(s, frames) {
  const W = 640, H = 230, l = 44, r = 10, top = 10, bot = 26;
  const t0 = frames[0].getTime(), t1 = frames[frames.length - 1].getTime();
  const x = (ms) => l + ((ms - t0) / (t1 - t0)) * (W - l - r);
  const obs = s.obs.map(([d, v]) => [Date.parse(d), v]);
  const all = obs.map((o) => o[1]).concat(s.era5, ...s.thr);
  const lo = Math.floor(Math.min(...all)) - 1, hi = Math.ceil(Math.max(...all)) + 1;
  const y = (v) => top + ((hi - v) / (hi - lo)) * (H - top - bot);
  const line = (pts, style) => `<polyline fill="none" style="${style}" points="${pts.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(" ")}"/>`;
  const half = 3 * 3600 * 1000;
  const shade = frames.map((f, k) => s.inside[k] ? `<rect x="${x(Math.max(t0, f - half)).toFixed(1)}" y="${top}" width="${(x(Math.min(t1, f.getTime() + half)) - x(Math.max(t0, f - half))).toFixed(1)}" height="${H - top - bot}" fill="#e9edf2"/>` : "").join("");
  const grid = ticks(lo, hi).map((v) => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="#d8dee6" stroke-width="1"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${num(v, 0)}</text>`).join("");
  const days = frames.filter((f) => f.getUTCHours() === 0).map((f) => `<line x1="${x(f.getTime())}" x2="${x(f.getTime())}" y1="${H - bot}" y2="${H - bot + 4}" stroke="#5b6b7d"/><text x="${x(f.getTime())}" y="${H - 8}" text-anchor="middle">${f.getUTCDate()} ${L().mon[f.getUTCMonth()]}</text>`).join("");
  const thr = s.thr.map((row, k) => line(frames.map((f, n) => [f.getTime(), row[n]]), `stroke:var(--c${k + 1});stroke-width:2`)).join("");
  const era5 = line(frames.map((f, n) => [f.getTime(), s.era5[n]]), "stroke:#1f4e8c;stroke-width:2.2");
  const dots = obs.map(([a, b]) => `<circle cx="${x(a).toFixed(1)}" cy="${y(b).toFixed(1)}" r="2.2" fill="#0f1e2e"/>`).join("");
  return `<div class="chart">
    <p class="chart-title">${s.name} <span class="muted">· ${coord(s.lat, s.lon)}</span></p>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${s.name}">
      ${shade}${grid}${days}
      <text x="12" y="${top + 4}" transform="rotate(-90 12 ${top + 4})" text-anchor="end">°C</text>
      ${thr}${era5}${line(obs, "stroke:#0f1e2e;stroke-width:1;opacity:.45")}${dots}
      <line class="cursor" x1="0" x2="0" y1="${top}" y2="${H - bot}" stroke="#0f1e2e" stroke-width="1.5" stroke-dasharray="4 3"/>
    </svg>
  </div>`;
}

function buildCharts(e) {
  if (!e.stations.length) { $("charts").innerHTML = ""; state.xOf = null; return; }
  const frames = state.frames, t0 = frames[0].getTime(), t1 = frames[frames.length - 1].getTime();
  state.xOf = (ms) => 44 + ((ms - t0) / (t1 - t0)) * (640 - 44 - 10);
  const key = `<p class="small chart-key">${["obs", "era5", "thr", "inside"].map((k) => `<span class="ki"><span class="key ${k}"></span>${t(`key_${k}`)}</span>`).join("")}</p>`;
  $("charts").innerHTML = `<h3 class="charts-title">${t("charts")}</h3>${key}${e.stations.map((s) => chart(s, frames)).join("")}<p class="small muted">${t("chart_note")}</p>`;
}

function show(i) {
  const n = state.frames.length;
  if (!n) return;
  state.i = (i + n) % n;
  const e = eventById(state.event), f = frame();
  const inside = f >= new Date(e.start) && f <= new Date(e.end);
  $("slider").value = state.i;
  $("map").src = mapUrl();
  $("layer").src = layerUrl();
  $("label").textContent = `${full(f)}${inside ? "" : ` · ${t("outside")}`}`;
  $("label").classList.toggle("outside", !inside);
  if (state.xOf) document.querySelectorAll("#charts .cursor").forEach((c) => { const v = state.xOf(f.getTime()).toFixed(1); c.setAttribute("x1", v); c.setAttribute("x2", v); });
}

function preload() {
  state.frames.forEach((f) => {
    new Image().src = `archive/maps/${state.lang}/t2m/${stem(f)}.png`;
    new Image().src = `archive/maps/layers/t2m/${state.layer}/${stem(f)}.png`;
  });
}

function stopPlay() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
  $("play").textContent = "▶";
}

function closeEvent() {
  stopPlay();
  document.querySelectorAll(".event").forEach((el) => {
    el.classList.remove("open");
    el.querySelector(".ev-head").setAttribute("aria-expanded", "false");
  });
  $("viewer").hidden = true;
  $("viewer-home").appendChild($("viewer"));
  state.event = null;
  writeUrl();
}

function openEvent(id, scroll = true) {
  const e = eventById(id), el = $(`ev-${id}`);
  if (!e || !el) { closeEvent(); return; }
  closeEvent();
  state.event = id;
  el.classList.add("open");
  el.querySelector(".ev-head").setAttribute("aria-expanded", "true");
  el.querySelector(".ev-body").appendChild($("viewer"));
  $("viewer").hidden = false;
  state.frames = framesOf(e);
  state.i = Math.max(0, state.frames.findIndex((f) => f.getTime() === Date.parse(e.peak)));
  $("slider").max = state.frames.length - 1;
  buildPicker();
  buildCard(e);
  buildCharts(e);
  drawOverlay(e);
  show(state.i);
  preload();
  writeUrl();
  if (scroll) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function renderAll() {
  const open = state.event;
  applyLang();
  buildInfo();
  buildList();
  writeUrl();
  if (open && data) openEvent(open, false);
}

function togglePlay() {
  if (state.timer) { stopPlay(); return; }
  state.timer = setInterval(() => show(state.i + 1), 700);
  $("play").textContent = "❚❚";
}

async function downloadImage() {
  const load = (src) => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; });
  const svg = new XMLSerializer().serializeToString($("overlay")).replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${data.size[0]}" height="${data.size[1]}"`);
  const [base, layer, over] = await Promise.all([load(mapUrl()), load(layerUrl()), load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)]);
  const c = document.createElement("canvas");
  c.width = base.naturalWidth; c.height = base.naturalHeight;
  const ctx = c.getContext("2d");
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(layer, 0, 0, c.width, c.height);
  ctx.drawImage(over, 0, 0, c.width, c.height);
  const a = document.createElement("a");
  a.download = `temp_extremes_era5_${state.event}_${state.layer}_${stem(frame())}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}

function bindEvents() {
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.lang) { state.lang = b.dataset.lang; renderAll(); }
    else if (b.dataset.layer) { state.layer = b.dataset.layer; buildPicker(); show(state.i); preload(); writeUrl(); }
    else if (b.dataset.event) { if (state.event === b.dataset.event) closeEvent(); else openEvent(b.dataset.event); }
  });
  $("prev").onclick = () => show(state.i - 1);
  $("next").onclick = () => show(state.i + 1);
  $("play").onclick = togglePlay;
  $("slider").oninput = (ev) => show(+ev.target.value);
  $("dl-image").onclick = downloadImage;
  document.addEventListener("keydown", (ev) => {
    if (!state.event || ev.target.tagName === "INPUT") return;
    if (ev.key === "ArrowLeft") show(state.i - 1);
    if (ev.key === "ArrowRight") show(state.i + 1);
  });
}

async function init() {
  readUrl();
  bindEvents();
  try {
    const r = await fetch(`archive/archive.json?t=${Date.now()}`, { cache: "no-store" });
    data = r.ok ? await r.json() : null;
  } catch { data = null; }
  renderAll();
}

init();
