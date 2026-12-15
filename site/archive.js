const I18N = {
  fr: {
    brand: "Extrêmes de température · Antarctique",
    eyebrow: "Outil de suivi · réanalyse ERA5",
    title: "Températures extrêmes en Antarctique",
    lead: "Les épisodes où la température à 2 m de la réanalyse ERA5 a dépassé, pendant au moins 48 h, les {p} percentiles de la climatologie ERA5 1991–2020, au sud de 60°S, depuis le 1er octobre 2026.",
    tab_forecast: "Prévision", tab_archive: "Archive", tab_method: "Méthode",
    list_label: "Archive ERA5", list_title: "Épisodes chauds depuis octobre 2026",
    info: "ERA5 du {first} au {last} · {n} · mis à jour le {gen}",
    events_n: (n) => `${n} événement${n > 1 ? "s" : ""}`,
    version_final: "Version définitive d'ERA5 jusqu'au {d}, version provisoire ERA5T ensuite (remplacée environ 3 mois après chaque mois).",
    version_t: "Version provisoire ERA5T, remplacée par la version définitive environ 3 mois après chaque mois.",
    noData: "L'archive n'est pas encore disponible.",
    noEvents: "Aucun épisode détecté sur la période.",
    ongoing: "en cours", max: "max",
    start: "Début", end: "Fin", duration: "Durée", level: "Niveau maximal", excess: "Excès maximal",
    area: "Surface au pic", stations: "Stations", none: "aucune",
    excess_txt: "+{v} K au-dessus du {pmin}, le {t}, à {pos}",
    outside: "hors événement",
    layer_all: "Les trois", download_image: "Télécharger l'image",
    legend_label: "Légende", legend_title: "Lecture des cartes", method_more: "Méthode détaillée →",
    legend: [
      "Cliquer sur un événement pour afficher sa carte et son curseur, qui couvre l'événement avec un jour avant et un jour après.",
      "Couleurs : écart de la température ERA5 à la médiane ERA5 1991–2020 du même point, de la même date (±2 j) et de la même heure UTC.",
      "{swatches} : seuil dépassé pendant au moins 48 h (8 pas de 6 h consécutifs), au sud de 60°S seulement.",
      "Cercle en tirets : 60°S. Croix : position de l'excès maximal de l'événement ouvert.",
      "Traits noirs : isobares tous les 4 hPa. Tirets verts : isotherme 0 °C.",
      "Un événement regroupe les pixels en épisode qui se touchent et se suivent dans le temps. Les autres zones colorées au même moment appartiennent à d'autres événements.",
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
    lead: "Episodes when ERA5 2 m temperature exceeded, for at least 48 h, the {p} percentiles of the ERA5 1991–2020 climatology, south of 60°S, since 1 October 2026.",
    tab_forecast: "Forecast", tab_archive: "Archive", tab_method: "Method",
    list_label: "ERA5 archive", list_title: "Warm episodes since October 2026",
    info: "ERA5 from {first} to {last} · {n} · updated {gen}",
    events_n: (n) => `${n} event${n > 1 ? "s" : ""}`,
    version_final: "Final ERA5 up to {d}, preliminary ERA5T afterwards (replaced about 3 months after each month).",
    version_t: "Preliminary ERA5T, replaced by the final version about 3 months after each month.",
    noData: "The archive is not available yet.",
    noEvents: "No episode detected over the period.",
    ongoing: "ongoing", max: "max",
    start: "Start", end: "End", duration: "Duration", level: "Highest level", excess: "Largest excess",
    area: "Area at peak", stations: "Stations", none: "none",
    excess_txt: "+{v} K above the {pmin}, on {t}, at {pos}",
    outside: "outside the event",
    layer_all: "All three", download_image: "Download image",
    legend_label: "Legend", legend_title: "Reading the maps", method_more: "Detailed method →",
    legend: [
      "Click an event to show its map and slider, which covers the event with one day before and after.",
      "Colours: departure of ERA5 temperature from the ERA5 1991–2020 median at the same point, date (±2 d) and UTC hour.",
      "{swatches}: threshold exceeded for at least 48 h (8 consecutive 6-h steps), south of 60°S only.",
      "Dashed circle: 60°S. Cross: location of the largest excess of the open event.",
      "Black lines: isobars every 4 hPa. Green dashes: 0 °C isotherm.",
      "An event groups the pixels in an episode that touch each other and follow each other in time. Other coloured areas at the same time belong to other events.",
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
const state = { lang: "fr", layer: "all", event: null, i: 0, frames: [], timer: null };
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

function t(key) {
  const v = L()[key];
  return typeof v === "string" ? v.replace("{p}", pctList()) : v;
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

function pos(lat, lon) {
  return `${num(Math.abs(lat), 1)}°S ${num(Math.abs(lon), 1)}°${lon < 0 ? L().west : "E"}`;
}

function where(e) { return e.stations.length ? e.stations.join(", ") : `${t("max")} ${pos(e.max_lat, e.max_lon)}`; }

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
  $("legend").innerHTML = t("legend").map((l) => `<li>${l.replace("{swatches}", swatches())}</li>`).join("");
}

function badges(e) {
  const live = e.ongoing ? `<span class="badge live">${t("ongoing")}</span>` : "";
  return `${live}<span class="badge k${e.level}">${t("max")} ${pct(percentiles()[e.level - 1])}</span>`;
}

function row(e) {
  return `<div class="event" id="ev-${e.id}">
    <button class="ev-head" data-event="${e.id}" aria-expanded="false">
      <span class="ev-dates">${short(new Date(e.start))} → ${short(new Date(e.end))}</span>
      <span class="ev-meta">${duration(e.hours)} · ${area(e.area)} · ${where(e)}</span>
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
    [t("excess"), fill(t("excess_txt"), { v: num(e.excess, 1), pmin: pct(percentiles()[0]), t: full(new Date(e.peak)), pos: pos(e.max_lat, e.max_lon) })],
    [t("area"), area(e.area)],
    [t("stations"), e.stations.length ? e.stations.join(", ") : t("none")],
  ];
  $("card").innerHTML = items.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
}

function drawOverlay(e) {
  const [w, h] = data.size, s = w / 1200;
  const [px, py] = [e.marker[0] * w, e.marker[1] * h];
  $("overlay").setAttribute("viewBox", `0 0 ${w} ${h}`);
  $("overlay").innerHTML = `
    <circle cx="${data.pole[0] * w}" cy="${data.pole[1] * h}" r="${data.r60 * w}" fill="none" stroke="#0f1e2e" stroke-width="${2 * s}" stroke-dasharray="${10 * s} ${8 * s}" opacity=".7"/>
    <g stroke-linecap="round">
      <path d="M${px - 16 * s} ${py - 16 * s}L${px + 16 * s} ${py + 16 * s}M${px - 16 * s} ${py + 16 * s}L${px + 16 * s} ${py - 16 * s}" stroke="#fff" stroke-width="${9 * s}"/>
      <path d="M${px - 16 * s} ${py - 16 * s}L${px + 16 * s} ${py + 16 * s}M${px - 16 * s} ${py + 16 * s}L${px + 16 * s} ${py - 16 * s}" stroke="#0f1e2e" stroke-width="${4.5 * s}"/>
    </g>`;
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
