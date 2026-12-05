import argparse
import datetime as dt
import json
import shutil
import time
import urllib.error
import urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np
import xarray as xr

SITE_DIR = Path("site")
WORK_DIR = Path("data/forecast")
THRESHOLD_FILES = {"t2m": Path("data/thresholds_t2m.nc"), "t850": Path("data/thresholds_t850.nc")}
ROOT = "https://data.ecmwf.int/forecasts"
MAX_STEP = 120
STEP = 6
RES = 0.5
LAT_NORTH = -30.0
DPI = 150
DOWNLOAD_WORKERS = 8
RENDER_WORKERS = 4
LANGS = ["fr", "en"]
LAYERS = ["k1", "k2", "k3", "all"]
FIGSIZE = (8, 9.2)
COLORS = {1: "#ffe14d", 2: "#ff8a00", 3: "#d400ff"}
SITES = [
    {"name": "Dumont d'Urville", "lat": -66.66, "lon": 140.00},
    {"name": "Concordia", "lat": -75.10, "lon": 123.35},
    {"name": "Neumayer III", "lat": -70.67, "lon": -8.27},
    {"name": "Vernadsky", "lat": -65.25, "lon": -64.26},
]
TEXT = {
    "t2m": {"fr": "Température à 2 m : anomalie et extrêmes", "en": "2 m temperature: anomaly and extremes"},
    "t850": {"fr": "Température à 850 hPa : anomalie et extrêmes", "en": "850 hPa temperature: anomaly and extremes"},
    "cbar": {"fr": "Écart à la médiane ERA5 1991–2020, même date (±15 j) et même heure UTC (K)",
             "en": "Departure from the ERA5 1991–2020 median, same date (±15 d) and UTC hour (K)"},
    "valid": {"fr": "valide", "en": "valid"},
    "zero": {"fr": "Isotherme 0 °C", "en": "0 °C isotherm"},
    "isobars": {"fr": "Isobares (tous les 4 hPa)", "en": "Isobars (every 4 hPa)"},
    "below": {"fr": "850 hPa sous la surface", "en": "850 hPa below ground"},
    "credit": {"fr": "Prévision ECMWF open data (CC-BY-4.0) · seuils ERA5 1991–2020 (Copernicus C3S) · isobares masquées si p$_s$ < 800 hPa",
               "en": "ECMWF open data forecast (CC-BY-4.0) · ERA5 1991–2020 thresholds (Copernicus C3S) · isobars masked where p$_s$ < 800 hPa"},
}
DAYS = {"fr": ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."], "en": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def grid():
    lat = np.round(np.arange(LAT_NORTH, -90 - RES / 2, -RES), 6)
    lon = np.round(np.arange(0, 360, RES), 6)
    return lat, lon


def url(base, step, ext):
    return f"{ROOT}/{base:%Y%m%d}/{base:%H}z/ifs/0p25/oper/{base:%Y%m%d%H}0000-{step}h-oper-fc.{ext}"


def http_get(address, rng=None, retries=6):
    headers = {"User-Agent": "antarctic-temp-extremes/1.0"}
    if rng:
        headers["Range"] = f"bytes={rng[0]}-{rng[1]}"
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(urllib.request.Request(address, headers=headers), timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise
            time.sleep(2 ** attempt)
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            time.sleep(2 ** attempt)
    raise RuntimeError(address)


def latest_run():
    now = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
    base = now.replace(hour=0 if now.hour < 12 else 12, minute=0, second=0, microsecond=0)
    for _ in range(8):
        try:
            http_get(url(base, MAX_STEP, "index"), retries=1)
            return base
        except Exception:
            base -= dt.timedelta(hours=12)
    raise RuntimeError("no recent HRES run")


def wanted(entry):
    if entry.get("levtype") == "sfc":
        return entry["param"] in ("2t", "msl", "sp")
    return entry["param"] == "t" and entry.get("levelist") == "850"


def decode(message):
    import eccodes
    gid = eccodes.codes_new_from_message(message)
    ni, nj = eccodes.codes_get(gid, "Ni"), eccodes.codes_get(gid, "Nj")
    lat0 = eccodes.codes_get(gid, "latitudeOfFirstGridPointInDegrees")
    lon0 = eccodes.codes_get(gid, "longitudeOfFirstGridPointInDegrees")
    dlat = eccodes.codes_get(gid, "jDirectionIncrementInDegrees")
    dlon = eccodes.codes_get(gid, "iDirectionIncrementInDegrees")
    sign = 1 if eccodes.codes_get(gid, "jScansPositively") else -1
    values = eccodes.codes_get_values(gid).reshape(nj, ni)
    eccodes.codes_release(gid)
    return values, lat0 + sign * dlat * np.arange(nj), np.mod(lon0 + dlon * np.arange(ni), 360)


def nearest(src, dst):
    idx = np.abs(src[None, :] - dst[:, None]).argmin(axis=1)
    assert np.abs(src[idx] - dst).max() < 1e-3
    return idx


def fetch_step(base, step, lat, lon):
    lines = http_get(url(base, step, "index")).decode().splitlines()
    entries = [e for e in map(json.loads, filter(None, lines)) if wanted(e)]
    grib = url(base, step, "grib2")

    def one(e):
        values, slat, slon = decode(http_get(grib, (e["_offset"], e["_offset"] + e["_length"] - 1)))
        key = "t850" if e["param"] == "t" else {"2t": "t2m"}.get(e["param"], e["param"])
        return key, values[nearest(slat, lat)][:, nearest(slon, lon)].astype(np.float32)

    with ThreadPoolExecutor(DOWNLOAD_WORKERS) as ex:
        fields = dict(ex.map(one, entries))
    fields["t850"] = np.where(fields["sp"] < 85000, np.nan, fields["t850"])
    fields["msl"] = fields["msl"] / 100
    return fields


def load_thresholds(lat, lon):
    out = {}
    for var, path in THRESHOLD_FILES.items():
        ds = xr.open_dataset(path)
        assert np.allclose(ds.lat.values, lat) and np.allclose(ds.lon.values, lon)
        out[var] = ds
    return out


def threshold_percentiles(thresholds):
    values = [[float(p) for p in ds.percentile.values] for ds in thresholds.values()]
    assert all(v == values[0] for v in values) and values[0][0] == 50 and len(values[0]) == 4
    return values[0][1:]


def pct_label(p, lang):
    return f"≥ {p:g}e percentile".replace(".", ",") if lang == "fr" else f"≥ {p:g}th percentile"


def doy365(t):
    doy = t.timetuple().tm_yday
    leap = t.year % 4 == 0 and (t.year % 100 != 0 or t.year % 400 == 0)
    return doy - 1 if leap and doy > 59 else doy


def thresholds_at(ds, valid):
    d = np.abs(ds.doy_centre.values - doy365(valid))
    pentad = int(np.argmin(np.minimum(d, 365 - d)))
    return ds.threshold.isel(pentad=pentad).sel(hour=valid.hour).values.astype(np.float32)


def classify(field, thr):
    with np.errstate(invalid="ignore"):
        return (field[None] >= thr[1:]).sum(axis=0).astype(np.uint8)


def site_records(fields, thr, cat, lat, lon):
    out = {}
    for s in SITES:
        i, j = np.abs(lat - s["lat"]).argmin(), np.abs(lon - np.mod(s["lon"], 360)).argmin()
        out[s["name"]] = {}
        for var in THRESHOLD_FILES:
            t = fields[var][i, j]
            out[s["name"]][var] = None if np.isnan(t) else {
                "t": round(float(t) - 273.15, 1), "cat": int(cat[var][i, j]),
                "thr": [round(float(x) - 273.15, 1) for x in thr[var][1:, i, j]]}
    return out


def fmt_time(t, lang, weekday=True):
    wd = DAYS[lang][t.weekday()] + " " if weekday else ""
    if lang == "fr":
        return f"{wd}{t:%d/%m/%Y %H} UTC"
    return f"{wd}{t.day} {MONTHS_EN[t.month - 1]} {t.year} {t:%H} UTC"


def map_axes(fig):
    import cartopy.crs as ccrs
    import matplotlib.path as mpath
    ax = fig.add_axes([0.02, 0.19, 0.96, 0.75], projection=ccrs.SouthPolarStereo())
    ax.set_extent([-180, 180, -90, LAT_NORTH], ccrs.PlateCarree())
    theta = np.linspace(0, 2 * np.pi, 200)
    ax.set_boundary(mpath.Path(np.c_[np.sin(theta), np.cos(theta)] * 0.5 + 0.5), transform=ax.transAxes)
    return ax


def save_png(fig, out, transparent=False):
    import io
    from PIL import Image
    buf = io.BytesIO()
    fig.savefig(buf, dpi=DPI, format="png", transparent=transparent)
    img = Image.open(buf)
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    if transparent:
        img.convert("RGBA").quantize(colors=32, method=Image.Quantize.FASTOCTREE).save(out, optimize=True)
    else:
        img.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT).save(out, optimize=True)


def closed(field, lat, lon, pad):
    from cartopy.util import add_cyclic_point
    row = np.full((1, field.shape[1]), pad)
    m = np.vstack([row, np.nan_to_num(field.astype(float), nan=pad), row])
    la = np.concatenate([[lat[0] + RES], lat, [lat[-1]]])
    m, lo = add_cyclic_point(m, coord=lon)
    X, Y = np.meshgrid(lo, la)
    return X, Y, m


def draw_sites(ax, pc):
    import matplotlib.patheffects as pe
    halo = [pe.withStroke(linewidth=3, foreground="white")]
    for s in SITES:
        ax.plot(s["lon"], s["lat"], "o", ms=6.5, mfc="white", mec="#0f1e2e", mew=1.6, transform=pc, zorder=10)
        ax.text(s["lon"], s["lat"], "  " + s["name"], fontsize=9, fontweight="bold", color="#0f1e2e",
                ha="left", va="center", path_effects=halo, transform=pc, zorder=11)


def legend_handles(var, lang, percentiles):
    from matplotlib.lines import Line2D
    from matplotlib.patches import Patch
    from itertools import zip_longest
    extremes = [Patch(facecolor=COLORS[k], edgecolor="#0f1e2e", label=pct_label(p, lang))
                for k, p in zip((1, 2, 3), percentiles)]
    others = [Line2D([], [], color="#1b5e20", lw=1.1, ls="--", label=TEXT["zero"][lang]),
              Line2D([], [], color="#1f1f1f", lw=0.6, label=TEXT["isobars"][lang])]
    if var == "t850":
        others.append(Patch(facecolor="#cfd4d9", label=TEXT["below"][lang]))
    return [h for pair in zip_longest(extremes, others) for h in pair if h is not None]


def draw_base(job, var):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import cartopy.crs as ccrs
    import cartopy.feature as cfeature
    from cartopy.util import add_cyclic_point
    d = np.load(job["npz"])
    lat, lon, pc = d["lat"], d["lon"], ccrs.PlateCarree()
    fig = plt.figure(figsize=FIGSIZE)
    ax = map_axes(fig)
    ax.add_feature(cfeature.OCEAN.with_scale("110m"), facecolor="#eef3f7", zorder=0)
    ax.add_feature(cfeature.LAND.with_scale("50m"), facecolor="#ffffff", zorder=0)
    anomaly, lo = add_cyclic_point(d[var] - d[f"{var}_p50"], coord=lon)
    X, Y = np.meshgrid(lo, lat)
    levels = np.arange(-20, 21, 2)
    cf = ax.contourf(X, Y, anomaly, levels=levels, cmap="RdBu_r", extend="both", transform=pc)
    if var == "t850":
        ax.contourf(*closed(np.isnan(d[var]), lat, lon, 0), levels=[0.5, 1.5], colors="#cfd4d9", transform=pc)
    t0, _ = add_cyclic_point(d[var] - 273.15, coord=lon)
    ax.contour(X, Y, t0, levels=[0], colors="#1b5e20", linewidths=1.1, linestyles="--", transform=pc)
    ax.coastlines("50m", linewidth=0.6, color="#3a3a3a")
    msl, _ = add_cyclic_point(np.where(d["sp"] < 80000, np.nan, d["msl"]), coord=lon)
    cs = ax.contour(X, Y, msl, levels=np.arange(920, 1060, 4), colors="#1f1f1f", linewidths=0.6, transform=pc)
    ax.clabel(cs, cs.levels[::2], fontsize=6, fmt="%d", inline_spacing=2)
    draw_sites(ax, pc)
    ax.gridlines(pc, linewidth=0.3, color="#888888", alpha=0.6, linestyle="--")
    cax = fig.add_axes([0.15, 0.15, 0.7, 0.014])
    cb = fig.colorbar(cf, cax=cax, orientation="horizontal", ticks=levels[::2])
    cb.ax.tick_params(labelsize=7)
    title = fig.text(0.03, 0.975, "", fontsize=10.5, weight="bold")
    sub = fig.text(0.03, 0.957, "", fontsize=8.5, color="#333333")
    credit = fig.text(0.5, 0.03, "", fontsize=6.3, color="#555555", ha="center")
    for lang in LANGS:
        title.set_text(TEXT[var][lang])
        sub.set_text(job["subtitle"][lang])
        cb.set_label(TEXT["cbar"][lang], fontsize=7.5)
        credit.set_text(TEXT["credit"][lang])
        leg = fig.legend(handles=legend_handles(var, lang, job["percentiles"]), loc="upper center",
                         bbox_to_anchor=(0.5, 0.108), ncol=3, fontsize=7.5, frameon=False, handlelength=2.2)
        save_png(fig, job["base"][lang][var])
        leg.remove()
    plt.close(fig)


def draw_layers(job, var):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.patheffects as pe
    import matplotlib.pyplot as plt
    import cartopy.crs as ccrs
    d = np.load(job["npz"])
    lat, lon, pc = d["lat"], d["lon"], ccrs.PlateCarree()
    excess = d[f"{var}_excess"]
    halo = [pe.withStroke(linewidth=2.6, foreground="#0f1e2e")]
    for layer in LAYERS:
        fig = plt.figure(figsize=FIGSIZE)
        fig.patch.set_alpha(0)
        ax = map_axes(fig)
        ax.patch.set_visible(False)
        ax.spines["geo"].set_visible(False)
        for k in ([1, 2, 3] if layer == "all" else [LAYERS.index(layer) + 1]):
            if (excess[k - 1] >= 0).any():
                X, Y, m = closed(excess[k - 1], lat, lon, -99)
                ax.contourf(X, Y, m, levels=[0, 999], colors=COLORS[k], alpha=0.5, transform=pc)
                c = ax.contour(X, Y, m, levels=[0], colors=COLORS[k], linewidths=1.3, transform=pc)
                c.set(path_effects=halo)
        draw_sites(ax, pc)
        save_png(fig, job["layers"][var][layer], transparent=True)
        plt.close(fig)


def render(job):
    import warnings
    warnings.filterwarnings("ignore")
    for var in THRESHOLD_FILES:
        draw_base(job, var)
        draw_layers(job, var)
    Path(job["npz"]).unlink()


def make_gif(pairs, out, width=720, ms=450):
    from PIL import Image
    frames = []
    for base, layer in pairs:
        img = Image.open(base).convert("RGBA")
        img.alpha_composite(Image.open(layer).convert("RGBA"))
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        frames.append(img.convert("RGB").quantize(colors=128, method=Image.Quantize.MEDIANCUT))
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=ms, loop=0, optimize=True)


def prepare_dirs():
    maps = SITE_DIR / "maps"
    shutil.rmtree(maps, ignore_errors=True)
    maps.mkdir(parents=True)
    (SITE_DIR / "data").mkdir(exist_ok=True)
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    return maps


def process_steps(base, steps, lat, lon, thresholds, percentiles, maps):
    frames, futures = [], []
    run = {lang: fmt_time(base, lang, weekday=False) for lang in LANGS}
    with ProcessPoolExecutor(RENDER_WORKERS) as pool:
        for step in steps:
            valid = base + dt.timedelta(hours=step)
            fields = fetch_step(base, step, lat, lon)
            thr = {v: thresholds_at(thresholds[v], valid) for v in THRESHOLD_FILES}
            cat = {v: classify(fields[v], thr[v]) for v in THRESHOLD_FILES}
            npz = WORK_DIR / f"frame_{step:03d}.npz"
            np.savez(npz, lat=lat, lon=lon, msl=fields["msl"], sp=fields["sp"],
                     **{v: fields[v] for v in THRESHOLD_FILES}, **{f"{v}_p50": thr[v][0] for v in THRESHOLD_FILES},
                     **{f"{v}_excess": fields[v][None] - thr[v][1:] for v in THRESHOLD_FILES})
            name = f"syn_{step:03d}.png"
            job = {"npz": str(npz), "percentiles": percentiles,
                   "base": {lang: {v: str(maps / lang / v / name) for v in THRESHOLD_FILES} for lang in LANGS},
                   "layers": {v: {layer: str(maps / "layers" / v / layer / name) for layer in LAYERS} for v in THRESHOLD_FILES},
                   "subtitle": {lang: f"ECMWF HRES · run {run[lang]} · +{step} h · {TEXT['valid'][lang]} {fmt_time(valid, lang)}"
                                for lang in LANGS}}
            futures.append(pool.submit(render, job))
            frames.append({"step": step, "valid": valid.strftime("%Y-%m-%dT%H:%MZ"), "file": name,
                           "sites": site_records(fields, thr, cat, lat, lon)})
            print(f"+{step:3d}h {valid:%d/%m %HZ}", flush=True)
        for f in futures:
            f.result()
    return frames


def make_gifs(base, frames, maps):
    gifs = {}
    for var in THRESHOLD_FILES:
        for lang in LANGS:
            out = maps / lang / f"temp_extremes_{base:%Y%m%d%H}_{var}_{lang}.gif"
            make_gif([(maps / lang / var / f["file"], maps / "layers" / var / "all" / f["file"]) for f in frames], out)
            gifs.setdefault(var, {})[lang] = str(out.relative_to(SITE_DIR))
    return gifs


def write_manifest(base, frames, gifs, percentiles):
    manifest = {"run": base.strftime("%Y-%m-%dT%HZ"),
                "generated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
                "model": "ECMWF IFS HRES 0.25° (open data)", "period": "1991-2020",
                "variables": list(THRESHOLD_FILES), "layers": LAYERS, "percentiles": percentiles,
                "sites": SITES, "frames": frames, "gif": gifs}
    (SITE_DIR / "data" / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", help="AAAA-MM-JJTHH, sinon le dernier run complet")
    ap.add_argument("--max-step", type=int, default=MAX_STEP)
    args = ap.parse_args()
    base = dt.datetime.strptime(args.run, "%Y-%m-%dT%H") if args.run else latest_run()
    steps = list(range(0, args.max_step + 1, STEP))
    lat, lon = grid()
    thresholds = load_thresholds(lat, lon)
    percentiles = threshold_percentiles(thresholds)
    maps = prepare_dirs()
    frames = process_steps(base, steps, lat, lon, thresholds, percentiles, maps)
    gifs = make_gifs(base, frames, maps)
    write_manifest(base, frames, gifs, percentiles)
