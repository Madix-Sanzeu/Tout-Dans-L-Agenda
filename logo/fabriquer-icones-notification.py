# =====================================================================
# fabriquer-icones-notification.py — LES ICÔNES DES NOTIFICATIONS
# ---------------------------------------------------------------------
# Fabrique, à partir de logo/logo-tda.png, les deux icônes des
# notifications Android, rangées dans android-ressources/notification/ :
#
# 1. ic_stat_tda.png (5 tailles) : la PETITE icône de la barre du haut.
#    Android l'affiche toujours en une seule couleur (blanc) : seule la
#    FORME compte. On garde donc la silhouette du galet, avec le τ découpé
#    dedans (transparent).
# 2. ic_notif_logo.png : la GRANDE icône, le logo en couleur, affichée
#    dans la notification elle-même (voir natif.js, largeIcon).
#
# Comment : les traits foncés du logo forment deux morceaux, le contour du
# galet (le plus grand) et le contour du τ. On « remplit » chacun pour
# obtenir leurs formes pleines, puis galet moins τ = la silhouette.
#
# À relancer si le logo change (Python 3 + Pillow, numpy, scipy) :
#   python3 logo/fabriquer-icones-notification.py
# puis augmenter VERSION dans js/config.js.
# =====================================================================
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

RACINE = Path(__file__).resolve().parent.parent
LOGO = RACINE / 'logo' / 'logo-tda.png'
SORTIE = RACINE / 'android-ressources' / 'notification'

# Tailles de la petite icône pour chaque densité d'écran Android (24 dp).
TAILLES = {'mdpi': 24, 'hdpi': 36, 'xhdpi': 48, 'xxhdpi': 72, 'xxxhdpi': 96}
TAILLE_GRANDE = 256      # grande icône (Android la réduit lui-même)
MARGE_TAU = 14           # épaisseur (en pixels du logo) gardée autour du τ découpé
MARGE_CADRE = 20         # petite marge autour du galet

logo = Image.open(LOGO).convert('RGBA')
pixels = np.array(logo).astype(int)
rouge, vert, bleu, opacite = (pixels[..., i] for i in range(4))
clarte = 0.3 * rouge + 0.59 * vert + 0.11 * bleu

# Les traits foncés, puis leurs morceaux séparés, du plus grand au plus petit.
fonce = (clarte < 125) & (opacite > 128)
morceaux, nombre = ndimage.label(fonce)
tailles = ndimage.sum(fonce, morceaux, range(1, nombre + 1))
ordre = np.argsort(tailles)[::-1] + 1
galet = ndimage.binary_fill_holes(morceaux == ordre[0])
tau = ndimage.binary_fill_holes(morceaux == ordre[1])
silhouette = galet & ~ndimage.binary_dilation(tau, iterations=MARGE_TAU)

# Un carré centré sur le galet (même cadrage pour les deux icônes).
ys, xs = np.where(galet)
demi = max(ys.max() - ys.min(), xs.max() - xs.min()) // 2 + MARGE_CADRE
cy, cx = (ys.min() + ys.max()) // 2, (xs.min() + xs.max()) // 2
cadre = (cx - demi, cy - demi, cx + demi, cy + demi)

blanc = np.zeros(pixels.shape[:2] + (4,), np.uint8)
blanc[..., :3] = 255
blanc[..., 3] = np.where(silhouette, 255, 0)
petite = Image.fromarray(blanc).crop(cadre)
for densite, taille in TAILLES.items():
    dossier = SORTIE / f'drawable-{densite}'
    dossier.mkdir(parents=True, exist_ok=True)
    petite.resize((taille, taille), Image.LANCZOS).save(dossier / 'ic_stat_tda.png')

dossier = SORTIE / 'drawable-nodpi'     # « nodpi » : une seule image pour tous les écrans
dossier.mkdir(parents=True, exist_ok=True)
logo.crop(cadre).resize((TAILLE_GRANDE, TAILLE_GRANDE), Image.LANCZOS).save(dossier / 'ic_notif_logo.png')
print('Icônes écrites dans', SORTIE)
