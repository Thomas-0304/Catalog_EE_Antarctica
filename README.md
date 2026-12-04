# Températures extrêmes en Antarctique

Site statique qui montre, pour le dernier run ECMWF HRES (0 à 120 h, toutes les 6 h), les points
de grille où la température prévue dépasse les 95e, 99e et 99,9e percentiles de la climatologie
ERA5 1991–2020. Deux variables : T2m et T850. Chaque pixel est classé seul (pas de critère de forme
ni de durée).

## Fichiers

- `era5_thresholds.py` : téléchargement ERA5 (CDS) et calcul des seuils, une seule fois.
- `forecast_maps.py` : téléchargement HRES (open data, requêtes HTTP Range), classement des pixels,
  cartes, GIF et `site/data/manifest.json`.
- `site/` : page HTML/CSS/JS (onglets Prévision et Méthode, FR/EN).
- `.github/workflows/update-site.yml` : régénère et publie le site toutes les 6 h.

## Seuils

Pour chaque point (0,5°, 30–90°S), chaque heure UTC (00, 06, 12, 18) et chaque pentade (73),
percentiles 50, 95, 99 et 99,9 de toutes les valeurs ERA5 dans une fenêtre de 31 jours centrée sur la
pentade, soit 930 valeurs par seuil. Le 50e sert au fond de carte (écart à la médiane).
Sortie : `data/thresholds_t2m.nc` et `data/thresholds_t850.nc` (int16, ~100–200 Mo chacun).

Sur Euler (≈30 Go de fichiers ERA5 ; mettre `ERA5_DIR` sur `$SCRATCH` en haut du script) :

```bash
conda env create -f environment.yml
conda activate temp-extremes
module load eth_proxy
sbatch --time=24:00:00 --mem-per-cpu=4G --wrap "python era5_thresholds.py download"
sbatch --time=04:00:00 --mem-per-cpu=16G --wrap "python era5_thresholds.py compute"
```

Il faut un compte CDS, la licence ERA5 acceptée et la clé dans `~/.cdsapirc`. Le téléchargement
reprend là où il s'est arrêté.

## Aperçu local

```bash
python forecast_maps.py --max-step 24
python -m http.server 8765 --directory site
```

## Publication sur GitHub Pages

1. Dépôt public, *Settings → Pages → Source : GitHub Actions*.
2. Seuils dans une release nommée `thresholds` (trop gros pour git) :

   ```bash
   gh release create thresholds data/thresholds_t2m.nc data/thresholds_t850.nc --title "Seuils ERA5 1991-2020"
   ```

3. *Actions → Cartes des températures extrêmes → Run workflow*.

GitHub désactive les workflows planifiés après 60 jours sans activité sur le dépôt.

## Sites

Liste `SITES` en haut de `forecast_maps.py`. La frise utilise le point de grille le plus proche.

## Limites

- Seuils ERA5, prévision IFS opérationnelle : les biais de chacun (T2m sur le plateau surtout)
  changent la fréquence des dépassements.
- Prévision échantillonnée de 0,25° à 0,5° (points communs), ERA5 interpolé à 0,5° par le CDS.
- T850 masquée là où p_s < 850 hPa.
- Le 99,9e percentile sur 930 valeurs est un ordre de grandeur.

Inspiré de https://github.com/nielsdutrievoz/antarctic-ar-detection (N. Dutrievoz).
