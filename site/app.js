const I18N = {
  fr: {
    brand: "Extrêmes de température · Antarctique",
    eyebrow: "Outil de suivi · prévision ECMWF",
    title: "Températures extrêmes en Antarctique",
    lead: "Où la température prévue dépasse-t-elle, pendant au moins 48 h, les {p} percentiles de la climatologie ERA5 1991–2020 ? Prévision déterministe ECMWF à 5 jours, mise à jour deux fois par jour.",
    tab_forecast: "Prévision", tab_archive: "Archive", tab_method: "Méthode",
    download_image: "Télécharger l'image", download_gif: "Télécharger l'animation (GIF)",
    sites_label: "Stations", sites_title: "Extrêmes aux sites",
    sites_help: "Une case par échéance (6 h), au point de grille le plus proche, colorée selon le niveau tenu pendant au moins 48 h. Cliquer sur une case pour afficher la carte.",
    legend_label: "Légende", legend_title: "Lecture des cartes",
    method_more: "Méthode détaillée →",
    run: "Run", generated: "généré le", valid: "valide",
    var_t2m: "T2m", var_t850: "T850 hPa",
    layer_all: "Les trois",
    below: "850 hPa sous la surface",
    inst: "dépassement instantané",
    legend: [
      "Couleurs : écart de la température prévue à la médiane ERA5 1991–2020 du même point, de la même date (±{hw} j) et de la même heure UTC.",
      "{swatches} : seuil dépassé pendant au moins 48 h (8 échéances consécutives), même climatologie.",
      "Traits noirs : isobares tous les 4 hPa. Tirets verts : isotherme 0 °C. Gris (T850) : niveau 850 hPa sous la surface.",
    ],
    footer: "Prévisions ECMWF open data (CC-BY-4.0) · réanalyse ERA5, Copernicus Climate Change Service. Inspiré du site « Rivières atmosphériques en Antarctique » de Niels Dutrievoz.",
    noData: "Pas encore de prévision publiée.",
  },
  en: {
    brand: "Temperature extremes · Antarctica",
    eyebrow: "Monitoring tool · ECMWF forecast",
    title: "Temperature extremes in Antarctica",
    lead: "Where does the forecast temperature exceed, for at least 48 h, the {p} percentiles of the ERA5 1991–2020 climatology? ECMWF 5-day deterministic forecast, updated twice a day.",
    tab_forecast: "Forecast", tab_archive: "Archive", tab_method: "Method",
    download_image: "Download image", download_gif: "Download animation (GIF)",
    sites_label: "Stations", sites_title: "Extremes at sites",
    sites_help: "One cell per lead time (6 h), at the nearest grid point, coloured by the level held for at least 48 h. Click a cell to show its map.",
    legend_label: "Legend", legend_title: "Reading the maps",
    method_more: "Detailed method →",
    run: "Run", generated: "generated", valid: "valid",
    var_t2m: "T2m", var_t850: "T850 hPa",
    layer_all: "All three",
    below: "850 hPa below ground",
    inst: "instantaneous exceedance",
    legend: [
      "Colours: departure of the forecast temperature from the ERA5 1991–2020 median at the same point, date (±{hw} d) and UTC hour.",
      "{swatches}: threshold exceeded for at least 48 h (8 consecutive lead times), same climatology.",
      "Black lines: isobars every 4 hPa. Green dashes: 0 °C isotherm. Grey (T850): 850 hPa level below ground.",
    ],
    footer: "ECMWF open data forecasts (CC-BY-4.0) · ERA5 reanalysis, Copernicus Climate Change Service. Inspired by Niels Dutrievoz's “Atmospheric rivers in Antarctica” site.",
    noData: "No forecast published yet.",
  },
};
const SWATCH = { k1: "var(--c1)", k2: "var(--c2)", k3: "var(--c3)" };
const DAYS = { fr: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
const $ = (id) => document.getElementById(id);
const state = { lang: "fr", variable: "t2m", layer: "all", i: 0, timer: null };
let manifest = null;

function readUrl() {
  const q = new URLSearchParams(location.search);
  state.lang = q.get("lang") === "en" ? "en" : "fr";
  state.variable = q.get("var") === "t850" ? "t850" : "t2m";
  state.layer = ["k1", "k2", "k3", "all"].includes(q.get("layer")) ? q.get("layer") : "all";
}

function writeUrl() {
  const q = new URLSearchParams({ lang: state.lang, var: state.variable, layer: state.layer });
  history.replaceState(null, "", `?${q}`);
  const al = $("archive-link");
  if (al) al.href = `archive.html?lang=${state.lang}`;
  const ml = $("method-link");
  if (ml) ml.href = `method.html?lang=${state.lang}`;
  const mdl = $("method-detail-link");
  if (mdl) mdl.href = `method.html?lang=${state.lang}`;
}

function percentiles() { return (manifest && manifest.percentiles) || [95, 99, 99.9]; }

function pct(p) { return state.lang === "fr" ? `${String(p).replace(".", ",")}e` : `${p}th`; }

function pctList() {
  const s = percentiles().map(pct);
  return `${s.slice(0, -1).join(", ")} ${state.lang === "fr" ? "et" : "and"} ${s[s.length - 1]}`;
}

function swatches() {
  return percentiles().map((p, i) => `<span class='swatch' style='background:var(--c${i + 1})'></span> ≥ ${pct(p)}`).join(" · ");
}

function t(key) {
  const v = I18N[state.lang][key];
  return typeof v === "string" ? v.replace("{p}", pctList()) : v;
}

function hw() {
  return (manifest && manifest.half_window) || 10;
}

function fmt(iso, weekday = true) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  const wd = weekday ? DAYS[state.lang][d.getUTCDay()] + " " : "";
  return `${wd}${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())} UTC`;
}

function parseRun(run) { return run.replace(/T(\d\d)Z$/, "T$1:00Z"); }

function applyLang() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === state.lang));
  document.querySelectorAll("[data-only]").forEach((el) => { el.hidden = el.dataset.only !== state.lang; });
  $("legend").innerHTML = t("legend").map((l) => `<li>${l.replace("{swatches}", swatches()).replace("{hw}", hw())}</li>`).join("");
}

function applyTab() {
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === "forecast"));
}

function buildPickers() {
  $("var-picker").innerHTML = manifest.variables
    .map((v) => `<button data-var="${v}" aria-pressed="${v === state.variable}">${t("var_" + v)}</button>`).join("");
  $("layer-picker").innerHTML = manifest.layers
    .map((l) => `<button data-layer="${l}" aria-pressed="${l === state.layer}">${SWATCH[l] ? `<span class="swatch" style="background:${SWATCH[l]}"></span>` : ""}${l === "all" ? t("layer_all") : "≥ " + pct(percentiles()[manifest.layers.indexOf(l)])}</button>`).join("");
}

function frame() { return manifest.frames[state.i]; }

function mapUrl() { return `maps/${state.lang}/${state.variable}/${frame().file}`; }

function layerUrl() { return `maps/layers/${state.variable}/${state.layer}/${frame().file}`; }

function show(i) {
  const n = manifest.frames.length;
  state.i = (i + n) % n;
  $("slider").value = state.i;
  $("map").src = mapUrl();
  $("layer").src = layerUrl();
  $("label").textContent = `+${frame().step} h · ${fmt(frame().valid)}`;
  $("dl-gif").href = manifest.gif[state.variable][state.lang];
  updateSites();
}

function buildSites() {
  $("sites").innerHTML = manifest.sites.map((s, k) => `
    <div class="site">
      <div class="site-head"><span class="site-name">${s.name}</span><span class="site-now" id="now-${k}"></span></div>
      <div class="strip">${manifest.frames.map((f, i) => {
        const r = f.sites[s.name][state.variable];
        const cls = r ? `k${r.cat}` : "na";
        const day = i > 0 && f.valid.slice(0, 10) !== manifest.frames[i - 1].valid.slice(0, 10) ? " day" : "";
        const tip = r ? `${fmt(f.valid)} · ${r.t} °C · ${t("inst")} ${r.inst ? "≥ " + pct(percentiles()[r.inst - 1]) : "–"}` : `${fmt(f.valid)} · ${t("below")}`;
        return `<button class="cell ${cls}${day}" data-i="${i}" title="${tip}"></button>`;
      }).join("")}</div>
      <div class="thr" id="thr-${k}"></div>
    </div>`).join("");
}

function updateSites() {
  manifest.sites.forEach((s, k) => {
    const r = frame().sites[s.name][state.variable];
    $(`now-${k}`).textContent = r ? `${r.t} °C` : "–";
    $(`thr-${k}`).textContent = r ? percentiles().map((p, i) => `p${p} ${r.thr[i]}`).join(" · ") + " °C" : t("below");
  });
  document.querySelectorAll(".cell").forEach((c) => c.classList.toggle("now", +c.dataset.i === state.i));
}

function renderAll() {
  applyLang();
  applyTab();
  writeUrl();
  if (!manifest) { $("info").textContent = t("noData"); return; }
  $("info").textContent = `${t("run")} ECMWF HRES ${fmt(parseRun(manifest.run), false)} · ${t("generated")} ${fmt(manifest.generated, false)}`;
  $("slider").max = manifest.frames.length - 1;
  buildPickers();
  buildSites();
  show(state.i);
}

function preload() {
  manifest.frames.forEach((f) => {
    new Image().src = `maps/${state.lang}/${state.variable}/${f.file}`;
    new Image().src = `maps/layers/${state.variable}/${state.layer}/${f.file}`;
  });
}

function togglePlay() {
  if (state.timer) { clearInterval(state.timer); state.timer = null; }
  else { state.timer = setInterval(() => show(state.i + 1), 700); }
  $("play").textContent = state.timer ? "❚❚" : "▶";
}

async function downloadImage() {
  const load = (src) => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; });
  const [base, layer] = await Promise.all([load(mapUrl()), load(layerUrl())]);
  const c = document.createElement("canvas");
  c.width = base.naturalWidth; c.height = base.naturalHeight;
  const ctx = c.getContext("2d");
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(layer, 0, 0, c.width, c.height);
  const a = document.createElement("a");
  a.download = `temp_extremes_${manifest.run}_${state.variable}_${state.layer}_${frame().file}`;
  a.href = c.toDataURL("image/png");
  a.click();
}

function bindEvents() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.lang) { state.lang = b.dataset.lang; renderAll(); }
    else if (b.dataset.var) { state.variable = b.dataset.var; renderAll(); preload(); }
    else if (b.dataset.layer) { state.layer = b.dataset.layer; renderAll(); preload(); }
    else if (b.dataset.i) { show(+b.dataset.i); }
  });
  $("prev").onclick = () => show(state.i - 1);
  $("next").onclick = () => show(state.i + 1);
  $("play").onclick = togglePlay;
  $("slider").oninput = (e) => show(+e.target.value);
  $("dl-image").onclick = downloadImage;
  document.addEventListener("keydown", (e) => {
    if (!manifest || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft") show(state.i - 1);
    if (e.key === "ArrowRight") show(state.i + 1);
  });
}

async function init() {
  readUrl();
  bindEvents();
  try {
    const r = await fetch(`data/manifest.json?t=${Date.now()}`, { cache: "no-store" });
    manifest = r.ok ? await r.json() : null;
  } catch { manifest = null; }
  renderAll();
  if (manifest) preload();
}

init();
