[Under preparation, not ready yet. Please do not have a look at this tool before it's ready]
This is a test

# Températures extrêmes en Antarctique

Site statique publié sur GitHub Pages. Pour le dernier run ECMWF HRES (0 à 120 h, toutes les 6 h), il
montre les points de grille où la température prévue dépasse les 95e, 99e et 99,9e percentiles de la
climatologie ERA5 1991–2020, pour T2m et T850. Chaque pixel est classé seul.

Tout tourne dans GitHub Actions : rien à installer en local.

## Fichiers

- `era5_thresholds.py` : téléchargement ERA5 (CDS) d'une année, puis calcul des percentiles.
- `forecast_maps.py` : téléchargement HRES (open data, requêtes HTTP Range), classement des pixels,
  cartes, GIF et `site/data/manifest.json`.
- `site/` : page HTML/CSS/JS (onglets Prévision et Méthode, FR/EN).
- `.github/workflows/build-thresholds.yml` : calcul des seuils (à la main, ou automatiquement quand
  `era5_thresholds.py` change).
- `.github/workflows/update-site.yml` : régénère et publie le site toutes les 6 h.

## Mise en place

1. Créer un dépôt **public** et y pousser ce dossier.
2. Compte sur https://cds.climate.copernicus.eu, accepter la licence ERA5 (page *Download* du jeu
   « ERA5 hourly data on single levels », section *Terms of use*), copier le *Personal Access Token*
   de la page de profil.
3. Dépôt → *Settings → Secrets and variables → Actions → New repository secret* :
   nom `CDSAPI_KEY`, valeur = le token.
4. Dépôt → *Settings → Pages → Source : GitHub Actions*.
5. *Actions → Seuils ERA5 → Run workflow*. Si des jobs échouent (file d'attente CDS) :
   *Re-run failed jobs*. À la fin, la release `thresholds` contient `thresholds_t2m.nc` et
   `thresholds_t850.nc`.
6. *Actions → Cartes des températures extrêmes → Run workflow*. Le site est ensuite à
   `https://<utilisateur>.github.io/<dépôt>/?lang=fr`.

## Seuils

Pour chaque point (0,5°, 30–90°S), chaque heure UTC (00, 06, 12, 18) et chaque pentade (73),
percentiles 50, 95, 99 et 99,9 de toutes les valeurs ERA5 dans une fenêtre de 31 jours centrée sur la
pentade, soit 930 valeurs par seuil. Le 50e sert au fond de carte (écart à la médiane).

Le workflow lance 60 jobs (2 variables × 30 ans, 4 à la fois). Chacun télécharge une année en GRIB,
la convertit en NetCDF int16 et la range dans la release `era5`. Une année déjà présente dans cette
release n'est pas retéléchargée : seul le premier calcul passe par le CDS. Deux jobs calculent ensuite
les percentiles et publient les fichiers dans la release `thresholds`, d'où le workflow des cartes les
lit. Quand le calcul réussit, le workflow des cartes se relance tout seul.

## Modifier les percentiles

1. Changer `PERCENTILES` en haut de `era5_thresholds.py`. Garder 4 valeurs : la médiane (50) en
   premier, puis les 3 seuils.
2. Pousser. Le workflow *Seuils ERA5* démarre seul, puis les cartes sont regénérées. Les étiquettes
   des cartes et de la page suivent les nouvelles valeurs.
3. Mettre à jour à la main les textes qui citent les valeurs : onglet Méthode (`site/index.html`),
   balise `description` de `index.html`, ce README.

## Sites

Liste `SITES` en haut de `forecast_maps.py`. La frise utilise le point de grille le plus proche.

## Entretien

- GitHub désactive les workflows planifiés d'un dépôt public après 60 jours sans activité :
  un commit ou *Enable workflow* les relance.
- Changer une couleur, un site ou un texte : modifier, pousser, le site se met à jour au run suivant.

## Limites

- Seuils ERA5, prévision IFS opérationnelle : les biais de chacun (T2m sur le plateau surtout)
  changent la fréquence des dépassements.
- Prévision échantillonnée de 0,25° à 0,5° (points communs), ERA5 interpolé à 0,5° par le CDS.
- T850 masquée là où p_s < 850 hPa.
- Un percentile très élevé (99,9e) sur 930 valeurs est un ordre de grandeur.

Inspiré de https://github.com/nielsdutrievoz/antarctic-ar-detection (N. Dutrievoz).
