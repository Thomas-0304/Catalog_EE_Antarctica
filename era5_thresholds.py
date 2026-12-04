import argparse
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

ERA5_DIR = Path("data/era5")
OUT_DIR = Path("data")
YEARS = range(1991, 2021)
HOURS = [0, 6, 12, 18]
PERCENTILES = [50, 95, 99, 99.9]
HALF_WINDOW = 15
RES = 0.5
LAT_NORTH = -30.0
LAT_CHUNK = 6
VARIABLES = {
    "t2m": ("reanalysis-era5-single-levels", {"variable": ["2m_temperature"]}),
    "t850": ("reanalysis-era5-pressure-levels", {"variable": ["temperature"], "pressure_level": ["850"]}),
}


def grid():
    lat = np.round(np.arange(LAT_NORTH, -90 - RES / 2, -RES), 6)
    lon = np.round(np.arange(0, 360, RES), 6)
    return lat, lon


def pentad_centres():
    return np.arange(3, 366, 5)


def doy365(time):
    t = pd.DatetimeIndex(time)
    return np.asarray(t.dayofyear - (t.is_leap_year & (t.dayofyear > 59)).astype(int))


def download(var, year):
    import cdsapi
    out = ERA5_DIR / f"{var}_{year}.nc"
    if out.exists():
        return out
    dataset, request = VARIABLES[var]
    request = dict(request, product_type=["reanalysis"], year=[str(year)],
                   month=[f"{m:02d}" for m in range(1, 13)], day=[f"{d:02d}" for d in range(1, 32)],
                   time=[f"{h:02d}:00" for h in HOURS], area=[LAT_NORTH, -180, -90, 180],
                   grid=[RES, RES], data_format="netcdf", download_format="unarchived")
    ERA5_DIR.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".part")
    cdsapi.Client().retrieve(dataset, request).download(str(tmp))
    tmp.rename(out)
    return out


def read_band(path, lat_band):
    ds = xr.open_dataset(path)
    da = ds[list(ds.data_vars)[0]]
    da = da.rename({k: v for k, v in {"valid_time": "time", "latitude": "lat", "longitude": "lon"}.items() if k in da.dims})
    da = da.squeeze(drop=True) if "pressure_level" in da.dims else da
    da = da.assign_coords(lon=np.round(np.mod(da.lon.values, 360), 6))
    da = da.isel(lon=np.unique(da.lon.values, return_index=True)[1]).sortby("lon")
    da = da.sortby("lat", ascending=False).sel(lat=lat_band, method="nearest")
    out = da.load()
    ds.close()
    return out


def band_percentiles(files, lat_band, lon):
    da = xr.concat([read_band(f, lat_band) for f in files], dim="time").transpose("time", "lat", "lon")
    da = da.sel(lon=lon, method="nearest")
    hours = pd.DatetimeIndex(da.time.values).hour
    doy = doy365(da.time.values)
    centres = pentad_centres()
    out = np.full((len(PERCENTILES), len(centres), len(HOURS), len(lat_band), len(lon)), np.nan, np.float32)
    for j, h in enumerate(HOURS):
        values = da.values[hours == h]
        days = doy[hours == h]
        for i, c in enumerate(centres):
            d = np.abs(days - c)
            sel = np.minimum(d, 365 - d) <= HALF_WINDOW
            out[:, i, j] = np.percentile(values[sel], PERCENTILES, axis=0)
    return out


def compute(var, files):
    lat, lon = grid()
    bands = [lat[i:i + LAT_CHUNK] for i in range(0, len(lat), LAT_CHUNK)]
    data = np.concatenate([band_percentiles(files, b, lon) for b in bands], axis=3)
    ds = xr.Dataset({"threshold": (("percentile", "pentad", "hour", "lat", "lon"), data)},
                    coords={"percentile": PERCENTILES, "pentad": np.arange(len(pentad_centres())),
                            "doy_centre": ("pentad", pentad_centres()), "hour": HOURS, "lat": lat, "lon": lon})
    ds.threshold.attrs.update(units="K", period=f"{YEARS[0]}-{YEARS[-1]}", window_days=2 * HALF_WINDOW + 1)
    out = OUT_DIR / f"thresholds_{var}.nc"
    enc = {"threshold": dict(dtype="int16", scale_factor=0.01, add_offset=250.0, _FillValue=-32768,
                             zlib=True, complevel=4, chunksizes=(len(PERCENTILES), 1, 1, len(lat), len(lon)))}
    ds.to_netcdf(out, encoding=enc)
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("step", choices=["download", "compute", "all"])
    ap.add_argument("--var", choices=list(VARIABLES), nargs="+", default=list(VARIABLES))
    args = ap.parse_args()
    for var in args.var:
        if args.step in ("download", "all"):
            files = [download(var, y) for y in YEARS]
        if args.step in ("compute", "all"):
            files = [ERA5_DIR / f"{var}_{y}.nc" for y in YEARS]
            print(compute(var, files))
