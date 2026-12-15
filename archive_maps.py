import argparse
import datetime as dt
import hashlib
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

import forecast_maps as fm

ERA5_DIR = Path("data/archive")
WORK_DIR = Path("data/archive_work")
SITE_DIR = Path("site/archive")
THRESHOLD_FILE = Path("data/thresholds_t2m.nc")
STATUS_FILE = ERA5_DIR / "status.json"
UPLOAD_FILE = ERA5_DIR / "upload.txt"
RENDERED_FILE = SITE_DIR / "rendered.json"
START = dt.date(2026, 10, 1)
SPINUP_DAYS = 2
LATENCY_DAYS = 5
FINAL_AFTER_MONTHS = 3
LAT_LIMIT = -60.0
MARGIN_STEPS = 4
EARTH_RADIUS = 6371.0
HOURS = [0, 6, 12, 18]
VAR = "t2m"
FIELDS = {"2t": "t2m", "msl": "msl", "sp": "sp"}
ENCODING = {"t2m": (0.01, 250.0), "msl": (1.0, 100000.0), "sp": (2.0, 80000.0)}
CREDIT = {"fr": "Réanalyse ERA5 (Copernicus C3S) · seuils ERA5 1991–2020 · dépassements au sud de 60°S · isobares masquées si p$_s$ < 800 hPa",
          "en": "ERA5 reanalysis (Copernicus C3S) · ERA5 1991–2020 thresholds · exceedances south of 60°S · isobars masked where p$_s$ < 800 hPa"}


def add_months(day, n):
    m = day.month - 1 + n
    return dt.date(day.year + m // 12, m % 12 + 1, 1)


def months(first, last):
    out, m = [], dt.date(first.year, first.month, 1)
    while m <= last:
        out.append(m)
        m = add_months(m, 1)
    return out


def iso(t):
    return pd.Timestamp(t).strftime("%Y-%m-%dT%H:%MZ")


def read_status():
    return json.loads(STATUS_FILE.read_text()) if STATUS_FILE.exists() else {}


def month_file(month):
    return ERA5_DIR / f"era5_{month:%Y%m}.nc"


def download(first, last):
    import cdsapi
    out = WORK_DIR / f"era5_{first:%Y%m%d}_{last:%Y%m%d}.grib"
    request = {"product_type": ["reanalysis"],
               "variable": ["2m_temperature", "mean_sea_level_pressure", "surface_pressure"],
               "year": [str(first.year)], "month": [f"{first.month:02d}"],
               "day": [f"{d:02d}" for d in range(first.day, last.day + 1)], "time": [f"{h:02d}:00" for h in HOURS],
               "area": [fm.LAT_NORTH, -180, -90, 180], "grid": [fm.RES, fm.RES],
               "data_format": "grib", "download_format": "unarchived"}
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    cdsapi.Client().retrieve("reanalysis-era5-single-levels", request).download(str(out))
    return out


def expver_of(gid):
    import eccodes
    try:
        return eccodes.codes_get_string(gid, "expver")
    except Exception:
        return "unknown"


def decode(path):
    import eccodes
    lat, lon = fm.grid()
    fields, expver = {}, set()
    with open(path, "rb") as f:
        while (gid := eccodes.codes_grib_new_from_file(f)) is not None:
            name = FIELDS[eccodes.codes_get(gid, "shortName")]
            ni, nj = eccodes.codes_get(gid, "Ni"), eccodes.codes_get(gid, "Nj")
            lat0 = eccodes.codes_get(gid, "latitudeOfFirstGridPointInDegrees")
            lon0 = eccodes.codes_get(gid, "longitudeOfFirstGridPointInDegrees")
            sign = 1 if eccodes.codes_get(gid, "jScansPositively") else -1
            slat = lat0 + sign * fm.RES * np.arange(nj)
            slon = np.mod(lon0 + fm.RES * np.arange(ni), 360)
            values = eccodes.codes_get_values(gid).reshape(nj, ni)
            date, hhmm = eccodes.codes_get(gid, "validityDate"), eccodes.codes_get(gid, "validityTime")
            expver.add(expver_of(gid))
            eccodes.codes_release(gid)
            field = values[fm.nearest(slat, lat)][:, fm.nearest(slon, lon)].astype(np.float32)
            fields.setdefault(name, {})[pd.Timestamp(f"{date}T{hhmm:04d}")] = field
    path.unlink()
    times = sorted(fields["t2m"])
    ds = xr.Dataset({k: (("time", "lat", "lon"), np.stack([v[t] for t in times])) for k, v in fields.items()},
                    coords={"time": times, "lat": lat, "lon": lon})
    return ds, expver


def fetch(first, last):
    try:
        return decode(download(first, last))
    except Exception as err:
        print(f"ERA5 {first} → {last} : {err}", flush=True)
        if last <= first:
            return None, set()
        return decode(download(first, last - dt.timedelta(days=1)))


def complete_days(ds):
    days = pd.DatetimeIndex(ds.time.values).normalize()
    counts = pd.Series(1, index=days).groupby(level=0).sum()
    full = counts.index[counts == len(HOURS)]
    return ds.isel(time=np.flatnonzero(days.isin(full))), (full.max().date() if len(full) else None)


def write_month(ds, month):
    enc = {v: dict(dtype="int16", scale_factor=s, add_offset=o, _FillValue=-32768, zlib=True, complevel=4)
           for v, (s, o) in ENCODING.items()}
    out, tmp = month_file(month), month_file(month).with_suffix(".tmp")
    ds.to_netcdf(tmp, encoding=enc)
    tmp.replace(out)
    return out


def update_month(month, end, today, status):
    key = f"{month:%Y-%m}"
    entry = status.get(key, {"last": None, "final": False, "expver": []})
    if entry["last"] and not month_file(month).exists():
        entry = {"last": None, "final": False, "expver": []}
    month_last = add_months(month, 1) - dt.timedelta(days=1)
    first = max(month, START - dt.timedelta(days=SPINUP_DAYS))
    last = min(month_last, end)
    refetch = today >= add_months(month, FINAL_AFTER_MONTHS + 1)
    if entry["final"] or (not refetch and entry["last"] and dt.date.fromisoformat(entry["last"]) >= last):
        return None
    start = first if refetch or not entry["last"] else dt.date.fromisoformat(entry["last"]) + dt.timedelta(days=1)
    new, expver = fetch(start, last)
    if new is None:
        return None
    new, done = complete_days(new)
    if done is None:
        return None
    if start > first:
        with xr.open_dataset(month_file(month)) as old:
            new = xr.concat([old.load(), new], dim="time")
        expver |= set(entry["expver"])
    status[key] = {"last": done.isoformat(), "final": refetch and done == month_last and "0005" not in expver,
                   "expver": sorted(expver)}
    print(f"ERA5 {key} : jusqu'au {done}, expver {sorted(expver)}", flush=True)
    return write_month(new, month)


def update_all(today, status):
    end = today - dt.timedelta(days=LATENCY_DAYS)
    changed = [update_month(m, end, today, status) for m in months(START - dt.timedelta(days=SPINUP_DAYS), end)]
    STATUS_FILE.write_text(json.dumps(status, indent=1))
    UPLOAD_FILE.write_text("\n".join([str(p) for p in changed if p] + [str(STATUS_FILE)]))


def load_threshold(lat, lon):
    thr = xr.open_dataset(THRESHOLD_FILE)
    assert np.allclose(thr.lat.values, lat) and np.allclose(thr.lon.values, lon)
    return thr


def load_series(status):
    files = [month_file(dt.date.fromisoformat(f"{k}-01")) for k in sorted(status)]
    ds = xr.concat([xr.open_dataset(f).load() for f in files if f.exists()], dim="time").sortby("time")
    step = np.diff(ds.time.values).astype("timedelta64[h]").astype(int)
    assert (step == fm.STEP).all(), "série ERA5 incomplète"
    return ds


def exceedance_series(ds, thr, south):
    times = pd.DatetimeIndex(ds.time.values)
    exceed = np.zeros((len(times), 3, south.sum(), ds.sizes["lon"]), bool)
    excess = np.zeros((len(times), south.sum(), ds.sizes["lon"]), np.float32)
    for n, t in enumerate(times):
        frame = {"fields": {VAR: ds[VAR].values[n]}, "thr": {VAR: fm.thresholds_at(thr, t)}}
        exceed[n] = fm.exceedance([frame], VAR)[0][:, south]
        excess[n] = (frame["fields"][VAR] - frame["thr"][VAR][1])[south]
    return times, exceed, excess


def label_objects(mask):
    from scipy import ndimage, sparse
    from scipy.sparse.csgraph import connected_components
    labels, n = ndimage.label(mask, structure=np.ones((3, 3, 3), bool))
    if n == 0:
        return labels
    a, b = labels[:, :, -1], labels[:, :, 0]
    nt, ni = a.shape
    rows, cols = [], []
    for s in (-1, 0, 1):
        for r in (-1, 0, 1):
            x = a[max(0, -s):nt - max(0, s), max(0, -r):ni - max(0, r)]
            y = b[max(0, s):nt - max(0, -s), max(0, r):ni - max(0, -r)]
            keep = (x > 0) & (y > 0)
            rows.append(x[keep])
            cols.append(y[keep])
    rows, cols = np.concatenate(rows), np.concatenate(cols)
    graph = sparse.coo_matrix((np.ones(len(rows)), (rows, cols)), shape=(n + 1, n + 1))
    comp = connected_components(graph, directed=False)[1]
    lut = np.concatenate([[0], np.unique(comp[1:], return_inverse=True)[1] + 1])
    return lut[labels]


def cell_area(lat):
    top, bottom = np.clip(lat + fm.RES / 2, -90, 90), np.clip(lat - fm.RES / 2, -90, 90)
    return EARTH_RADIUS ** 2 * np.radians(fm.RES) * np.abs(np.sin(np.radians(top)) - np.sin(np.radians(bottom)))


def describe(labels, persist, excess, times, lat, lon):
    from scipy import ndimage
    area = cell_area(lat)
    sites = [(s["name"],) + fm.site_index(s, lat, lon) for s in fm.SITES if s["lat"] <= LAT_LIMIT]
    events = []
    for k, sl in enumerate(ndimage.find_objects(labels), start=1):
        if sl is None:
            continue
        m = labels[sl] == k
        steps = sl[0].start + np.flatnonzero(m.any(axis=(1, 2)))
        first, last = steps[0], steps[-1]
        if times[last].date() < START:
            continue
        held = persist[sl[0], :, sl[1], sl[2]] & m[:, None]
        ex = np.where(m, excess[sl], -np.inf)
        t, i, j = np.unravel_index(ex.argmax(), ex.shape)
        i, j = sl[1].start + i, sl[2].start + j
        events.append({"id": f"{times[first]:%Y%m%d%H}-{i}-{j}", "start": iso(times[first]), "end": iso(times[last]),
                       "hours": int(last - first + 1) * fm.STEP, "level": int(held.any(axis=(0, 2, 3)).nonzero()[0].max() + 1),
                       "excess": round(float(ex.max()), 1), "peak": iso(times[sl[0].start + t]),
                       "max_lat": round(float(lat[i]), 2), "max_lon": round(float((lon[j] + 180) % 360 - 180), 2),
                       "area": int(round(float((m * area[sl[1]][None, :, None]).sum(axis=(1, 2)).max()), -2)),
                       "stations": [name for name, si, sj in sites if (labels[:, si, sj] == k).any()],
                       "ongoing": bool(last == len(times) - 1),
                       "window": [iso(times[max(0, first - MARGIN_STEPS)]), iso(times[min(len(times) - 1, last + MARGIN_STEPS)])],
                       "steps": [int(max(0, first - MARGIN_STEPS)), int(min(len(times) - 1, last + MARGIN_STEPS))]})
    return sorted(events, key=lambda e: e["start"], reverse=True)


def image_coords(points):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import cartopy.crs as ccrs
    fig = plt.figure(figsize=fm.FIGSIZE, dpi=fm.DPI)
    ax = fm.map_axes(fig)
    fig.canvas.draw()
    w, h = fig.canvas.get_width_height()
    lons, lats = np.array(points, float).T
    xy = ax.projection.transform_points(ccrs.PlateCarree(), lons, lats)[:, :2]
    px = ax.transData.transform(xy)
    plt.close(fig)
    return np.c_[px[:, 0] / w, 1 - px[:, 1] / h], (w, h)


def place_markers(events):
    xy, size = image_coords([(e["max_lon"], e["max_lat"]) for e in events] + [(0, -90), (0, LAT_LIMIT)])
    for e, p in zip(events, xy):
        e["marker"] = [round(float(p[0]), 4), round(float(p[1]), 4)]
    pole, edge = xy[-2], xy[-1]
    radius = float(np.hypot(*((edge - pole) * size))) / size[0]
    return {"size": list(size), "pole": [round(float(v), 4) for v in pole], "r60": round(radius, 4)}


def frame_steps(events):
    return sorted({n for e in events for n in range(e["steps"][0], e["steps"][1] + 1)})


def frame_name(t):
    return f"{t:%Y%m%d%H}.png"


def fingerprint(*arrays):
    h = hashlib.md5()
    for a in arrays:
        h.update(np.ascontiguousarray(a).tobytes())
    return h.hexdigest()


def render_one(job):
    import warnings
    warnings.filterwarnings("ignore")
    fm.draw_base(job, VAR)
    fm.draw_layers(job, VAR)
    Path(job["npz"]).unlink()


def render_frames(ds, thr, persist, south, steps, times, percentiles):
    lat, lon = ds.lat.values, ds.lon.values
    maps = SITE_DIR / "maps"
    rendered = json.loads(RENDERED_FILE.read_text()) if RENDERED_FILE.exists() else {}
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    keep, futures = {}, []
    with ProcessPoolExecutor(fm.RENDER_WORKERS) as pool:
        for n in steps:
            t = times[n].to_pydatetime()
            name = frame_name(t)
            field, th = ds[VAR].values[n], fm.thresholds_at(thr, t)
            held = np.zeros((3,) + field.shape, bool)
            held[:, south] = persist[n]
            excess = field[None] - th[1:]
            shown = np.where(held, excess, np.minimum(excess, -0.1))
            msl, sp = ds.msl.values[n] / 100, ds.sp.values[n]
            keep[name] = fingerprint(field, msl, sp, shown)
            job = {"npz": str(WORK_DIR / f"frame_{name}.npz"), "percentiles": percentiles, "credit": CREDIT,
                   "base": {lang: {VAR: str(maps / lang / VAR / name)} for lang in fm.LANGS},
                   "layers": {VAR: {layer: str(maps / "layers" / VAR / layer / name) for layer in fm.LAYERS}},
                   "subtitle": {lang: f"ERA5 · {fm.fmt_time(t, lang)}" for lang in fm.LANGS}}
            paths = [job["base"][lang][VAR] for lang in fm.LANGS] + list(job["layers"][VAR].values())
            if rendered.get(name) == keep[name] and all(Path(p).exists() for p in paths):
                continue
            np.savez(job["npz"], lat=lat, lon=lon, msl=msl, sp=sp, t2m=field, t2m_p50=th[0], t2m_shown=shown)
            futures.append(pool.submit(render_one, job))
        for f in futures:
            f.result()
    for png in maps.glob("**/*.png"):
        if png.name not in keep:
            png.unlink()
    RENDERED_FILE.write_text(json.dumps(keep))
    return len(futures)


def final_until(status):
    until = None
    for key in sorted(status):
        if not status[key]["final"]:
            break
        until = (add_months(dt.date.fromisoformat(f"{key}-01"), 1) - dt.timedelta(days=1)).isoformat()
    return until


def write_json(events, times, status, percentiles, geometry):
    out = {"generated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "dataset": "ERA5",
           "first": f"{START.isoformat()}T00:00Z", "last": iso(times[-1]), "final_until": final_until(status),
           "percentiles": percentiles, "min_hours": fm.MIN_HOURS, "lat_limit": LAT_LIMIT, "layers": fm.LAYERS,
           "sites": [s["name"] for s in fm.SITES], **geometry, "events": events}
    (SITE_DIR / "archive.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--today", help="AAAA-MM-JJ, sinon la date du jour (UTC)")
    args = ap.parse_args()
    today = dt.date.fromisoformat(args.today) if args.today else dt.datetime.now(dt.timezone.utc).date()
    ERA5_DIR.mkdir(parents=True, exist_ok=True)
    SITE_DIR.mkdir(parents=True, exist_ok=True)
    status = read_status()
    update_all(today, status)
    lat, lon = fm.grid()
    south = lat <= LAT_LIMIT
    thr = load_threshold(lat, lon)
    percentiles = [float(p) for p in thr.percentile.values[1:]]
    ds = load_series(status)
    times, exceed, excess = exceedance_series(ds, thr, south)
    persist = fm.episodes(exceed, fm.MIN_HOURS // fm.STEP)
    labels = label_objects(persist[:, 0])
    events = describe(labels, persist, excess, times, lat[south], lon)
    geometry = place_markers(events)
    print(f"{len(events)} événements, {render_frames(ds, thr, persist, south, frame_steps(events), times, percentiles)} cartes dessinées")
    write_json(events, times, status, percentiles, geometry)
