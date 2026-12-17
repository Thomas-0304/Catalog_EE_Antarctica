[Under preparation, not ready yet. Please do not have a look at this tool before it's ready]

# Températures extrêmes en Antarctique

Site statique publié sur GitHub Pages. Pour le dernier run ECMWF HRES (0 à 120 h, toutes les 6 h), il
montre les points de grille où la température prévue dépasse les 90e, 95e et 99e percentiles de la
climatologie ERA5 1991–2020 pendant au moins 48 h, pour T2m et T850. Chaque pixel est classé seul.

Tout tourne dans GitHub Actions : rien à installer en local.

## Fichiers

- `era5_thresholds.py` : téléchargement ERA5 (CDS) d'une année, puis calcul des percentiles.
- `forecast_maps.py` : téléchargement HRES (open data, requêtes HTTP Range), classement des pixels,
  cartes, GIF et `site/data/manifest.json`.
- `archive_maps.py` : archive ERA5 depuis octobre 2026 (téléchargement CDS, événements, cartes,
  `site/archive/archive.json`).
- `site/` : pages HTML/CSS/JS (onglets Prévision, Archive et Méthode, FR/EN).
- `.github/workflows/build-thresholds.yml` : calcul des seuils (à la main, ou automatiquement quand
  `era5_thresholds.py` change).
- `.github/workflows/archive.yml` : met à jour l'archive ERA5 une fois par jour.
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
   *Re-run failed jobs*. À la fin, la release `thresholds` contient `thresholds_t2m.nc`,
   `thresholds_t850.nc` et les séries du pixel exemple `example_t2m.nc` et `example_t850.nc`.
6. *Actions → Cartes des températures extrêmes → Run workflow*. Le site est ensuite à
   `https://<utilisateur>.github.io/<dépôt>/?lang=fr`.

## Seuils

Pour chaque point (0,5°, 30–90°S), chaque heure UTC (00, 06, 12, 18) et chaque jour calendaire (365),
percentiles de `PERCENTILES` (aujourd'hui 50, 99, 99,5 et 100) des valeurs ERA5 de ce jour ±10 jours
(`HALF_WINDOW`) sur 1991–2020, soit 630 valeurs par seuil (638 autour du 29 février, rattaché au 28). Le 50e sert au fond de carte
(écart à la médiane). Le script garde aussi la série ERA5 complète du pixel de Concordia
(`EXAMPLE`), qui alimente l'exemple en direct de la page Méthode.

## Critère de durée

Dans `forecast_maps.py`, un pixel n'est coloré au niveau d'un percentile que s'il dépasse ce seuil
pendant au moins `MIN_HOURS` = 48 h, soit 8 échéances consécutives (définition générique de l'OMM).
Le critère est appliqué pixel par pixel et percentile par percentile, dans la fenêtre 0–120 h.

Le workflow lance 60 jobs (2 variables × 30 ans, 4 à la fois). Chacun télécharge une année en GRIB,
la convertit en NetCDF int16 et la range dans la release `era5`. Une année déjà présente dans cette
release n'est pas retéléchargée : seul le premier calcul passe par le CDS. Deux jobs calculent ensuite
les percentiles et publient les fichiers dans la release `thresholds`, d'où le workflow des cartes les
lit. Quand le calcul réussit, le workflow des cartes se relance tout seul.

## Archive ERA5

`archive_maps.py` applique la même méthode (seuils, pas de 6 h, critère de 48 h) à ERA5 depuis le
1er octobre 2026 (`START`), pour T2m seulement.

- Chaque jour (workflow *Archive ERA5*, 13:17 UTC), le script télécharge les jours manquants jusqu'à
  J-5 (`LATENCY_DAYS`) : T2m, pression au niveau de la mer et pression de surface, un NetCDF par mois.
  Il commence le 29 septembre (`SPINUP_DAYS`) pour que le critère de 48 h soit évalué dès le 1er octobre.
- Les mois récents sont en ERA5T (provisoire). Chaque mois est retéléchargé une fois,
  `FINAL_AFTER_MONTHS` = 3 mois après sa fin ; `status.json` note s'il est définitif (`expver` 0001).
- Seuls les pixels au sud de `LAT_LIMIT` = 60°S comptent. Les pixels en épisode ≥ 48 h au-dessus du
  seuil le plus bas qui se touchent (côté ou coin, y compris à 180°) et se suivent dans le temps
  forment un événement (`scipy.ndimage.label`). Pas de taille minimale.
- Seuls les événements où au moins un pixel tient le seuil le plus haut pendant 48 h sont gardés
  (`MIN_LEVEL` = 3, soit le 100e percentile) : les autres ne sont ni listés ni cartographiés.
- Stations : `stations_ghcnh.csv` liste les stations GHCNh (NOAA) au sud de 60°S. Pour chaque
  événement, les stations dont le point de grille le plus proche fait partie de l'événement ont un
  graphique (température observée, T2m ERA5 et seuils du point de grille). Les relevés sont lus à
  chaque run dans les fichiers annuels GHCNh ; les valeurs de qualité 2, 3, 6 ou 7 (douteuses ou
  erronées) sont écartées. Modifier ce fichier relance l'archive.
- Les cartes sont dessinées pour chaque événement, avec `MARGIN_STEPS` = 4 pas (1 jour) avant et
  après. Une carte déjà dessinée n'est refaite que si ses données changent.
- Tout est gardé dans la release `archive` : fichiers mensuels, `status.json` et
  `archive_site.tar.gz` (cartes et `archive.json`). Le workflow du site récupère ce dernier avant de
  publier, et se relance seul quand l'archive a été mise à jour.
- Le tag `archive` doit exister sur GitLab (`git tag archive && git push origin archive`) : le
  miroir efface sur GitHub les tags absents de GitLab, ce qui repasse la release en brouillon. Même
  chose pour `era5` et `thresholds`.
- Taille : environ 0,5 Mo de cartes par pas de 6 h, soit environ 0,7 Go par an. Un site GitHub Pages
  publié est limité à 1 Go : à surveiller après environ un an.

## Modifier la fenêtre

`HALF_WINDOW` existe dans `era5_thresholds.py` et dans `forecast_maps.py` : les deux doivent
avoir la même valeur. `forecast_maps.py` s'arrête avec un message clair si ce n'est pas le cas,
car le fichier de seuils garde la largeur de fenêtre avec laquelle il a été calculé. Changer
`era5_thresholds.py` relance le calcul des seuils (environ 30 min) ; les cartes, les légendes et
l'exemple de la page Méthode prennent la nouvelle fenêtre au run suivant.

## Modifier les percentiles

1. Changer `PERCENTILES` en haut de `era5_thresholds.py`. Garder 4 valeurs : la médiane (50) en
   premier, puis les 3 seuils.
2. Pousser. Le workflow *Seuils ERA5* démarre seul, puis les cartes sont regénérées. Les étiquettes
   des cartes et de la page suivent les nouvelles valeurs.
3. Mettre à jour à la main les textes qui citent les valeurs : `site/method.html`,
   balise `description` de `site/index.html`, ce README.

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
- Le 99e percentile sur 630 valeurs se situe juste sous les 7 valeurs les plus chaudes : c'est un ordre de grandeur.
- Une fenêtre de 21 jours mélange un peu le cycle saisonnier dans les seuils (Brunner et Voigt 2024),
  surtout en intersaison.
- Les épisodes à cheval sur les bords de la fenêtre de prévision sont comptés sur leur partie visible.

Inspiré de https://github.com/nielsdutrievoz/antarctic-ar-detection (N. Dutrievoz).
