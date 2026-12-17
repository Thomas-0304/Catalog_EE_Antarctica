import argparse
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

ERA5_DIR = Path("data/era5")
OUT_DIR = Path("data")
YEARS = range(1991, 2021)
HOURS = [0, 6, 12, 18]
PERCENTILES = [50, 99, 99.5, 100]
HALF_WINDOW = 10
RES = 0.5
LAT_NORTH = -30.0
LAT_CHUNK = 11
EXAMPLE = {"name": "Concordia", "lat": -75.10, "lon": 123.35}
VARIABLES = {
    "t2m": ("reanalysis-era5-single-levels", {"variable": ["2m_temperature"]}),
    "t850": ("reanalysis-era5-pressure-levels", {"variable": ["temperature"], "pressure_level": ["850"]}),
}


def grid():
    lat = np.round(np.arange(LAT_NORTH, -90 - RES / 2, -RES), 6)
    lon = np.round(np.arange(0, 360, RES), 6)
    return lat, lon


def calendar_days():
    return np.arange(1, 366)


def doy365(time):
    t = pd.DatetimeIndex(time)
    return np.asarray(t.dayofyear - (t.is_leap_year & (t.dayofyear > 59)).astype(int))


def download(var, year):
    import cdsapi
    out = ERA5_DIR / f"{var}_{year}.grib"
    dataset, request = VARIABLES[var]
    request = dict(request, product_type=["reanalysis"], year=[str(year)],
                   month=[f"{m:02d}" for m in range(1, 13)], day=[f"{d:02d}" for d in range(1, 32)],
                   time=[f"{h:02d}:00" for h in HOURS], area=[LAT_NORTH, -180, -90, 180],
                   grid=[RES, RES], data_format="grib", download_format="unarchived")
    ERA5_DIR.mkdir(parents=True, exist_ok=True)
    cdsapi.Client().retrieve(dataset, request).download(str(out))
    return out


def decode_grib(path):
    import eccodes
    lat, lon = grid()
    times, fields = [], []
    with open(path, "rb") as f:
        while (gid := eccodes.codes_grib_new_from_file(f)) is not None:
            ni, nj = eccodes.codes_get(gid, "Ni"), eccodes.codes_get(gid, "Nj")
            lat0 = eccodes.codes_get(gid, "latitudeOfFirstGridPointInDegrees")
            lon0 = eccodes.codes_get(gid, "longitudeOfFirstGridPointInDegrees")
            sign = 1 if eccodes.codes_get(gid, "jScansPositively") else -1
            slat = np.round(lat0 + sign * RES * np.arange(nj), 6)
            slon = np.round(np.mod(lon0 + RES * np.arange(ni), 360), 6)
            values = eccodes.codes_get_values(gid).reshape(nj, ni)
            date, hhmm = eccodes.codes_get(gid, "validityDate"), eccodes.codes_get(gid, "validityTime")
            eccodes.codes_release(gid)
            i = np.abs(slat[None] - lat[:, None]).argmin(axis=1)
            j = np.abs(slon[None] - lon[:, None]).argmin(axis=1)
            fields.append(values[i][:, j].astype(np.float32))
            times.append(pd.Timestamp(f"{date}T{hhmm:04d}"))
    order = np.argsort(times)
    return pd.DatetimeIndex(times)[order], np.stack(fields)[order], lat, lon


def grib_to_netcdf(var, year, grib):
    times, data, lat, lon = decode_grib(grib)
    out = ERA5_DIR / f"{var}_{year}.nc"
    da = xr.DataArray(data, dims=("time", "lat", "lon"), coords={"time": times, "lat": lat, "lon": lon}, name=var)
    enc = {var: dict(dtype="int16", scale_factor=0.01, add_offset=250.0, _FillValue=-32768,
                     zlib=True, complevel=4, chunksizes=(len(times), LAT_CHUNK, len(lon)))}
    da.to_netcdf(out, encoding=enc)
    grib.unlink()
    return out


def read_band(files, lat_band):
    parts = []
    for f in files:
        with xr.open_dataset(f) as ds:
            parts.append(ds[list(ds.data_vars)[0]].sel(lat=lat_band).load())
    return xr.concat(parts, dim="time")


def band_percentiles(files, lat_band, lon):
    da = read_band(files, lat_band)
    hours = pd.DatetimeIndex(da.time.values).hour
    doy = doy365(da.time.values)
    centres = calendar_days()
    out = np.full((len(PERCENTILES), len(centres), len(HOURS), len(lat_band), len(lon)), np.nan, np.float32)
    for j, h in enumerate(HOURS):
        values = da.values[hours == h]
        days = doy[hours == h]
        for i, c in enumerate(centres):
            d = np.abs(days - c)
            out[:, i, j] = np.percentile(values[np.minimum(d, 365 - d) <= HALF_WINDOW], PERCENTILES, axis=0)
    return out


def compute(var):
    files = [ERA5_DIR / f"{var}_{y}.nc" for y in YEARS]
    lat, lon = grid()
    bands = [lat[i:i + LAT_CHUNK] for i in range(0, len(lat), LAT_CHUNK)]
    data = np.concatenate([band_percentiles(files, b, lon) for b in bands], axis=3)
    ds = xr.Dataset({"threshold": (("percentile", "doy", "hour", "lat", "lon"), data)},
                    coords={"percentile": PERCENTILES, "doy": calendar_days(), "hour": HOURS, "lat": lat, "lon": lon})
    ds.threshold.attrs.update(units="K", period=f"{YEARS[0]}-{YEARS[-1]}", window_days=2 * HALF_WINDOW + 1)
    out = OUT_DIR / f"thresholds_{var}.nc"
    enc = {"threshold": dict(dtype="int16", scale_factor=0.01, add_offset=250.0, _FillValue=-32768,
                             zlib=True, complevel=4, chunksizes=(len(PERCENTILES), 1, 1, len(lat), len(lon)))}
    ds.to_netcdf(out, encoding=enc)
    return out


def example_series(var):
    lat, lon = grid()
    i, j = np.abs(lat - EXAMPLE["lat"]).argmin(), np.abs(lon - np.mod(EXAMPLE["lon"], 360)).argmin()
    files = [ERA5_DIR / f"{var}_{y}.nc" for y in YEARS]
    da = read_band(files, lat[i:i + 1]).isel(lat=0).sel(lon=lon[j])
    da.attrs.update(site=EXAMPLE["name"], units="K")
    out = OUT_DIR / f"example_{var}.nc"
    da.to_netcdf(out, encoding={da.name: dict(dtype="int16", scale_factor=0.01, add_offset=250.0, _FillValue=-32768)})
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("step", choices=["year", "compute"])
    ap.add_argument("--var", choices=list(VARIABLES), required=True)
    ap.add_argument("--year", type=int)
    args = ap.parse_args()
    if args.step == "year":
        print(grib_to_netcdf(args.var, args.year, download(args.var, args.year)))
    if args.step == "compute":
        print(compute(args.var))
        print(example_series(args.var))
