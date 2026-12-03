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
# Comment : le galet = tout ce qui est opaque dans le logo, « rempli ».
# Les parties d'un vert franc forment deux grands morceaux : l'anneau du
# galet et le τ. Une fois remplis, le τ est le plus petit des deux.
# Silhouette = galet moins τ (avec une petite marge autour du τ).
#
# À relancer si le logo change (Python 3 + Pillow, numpy, scipy), APRÈS
# logo/fabriquer-icones-appli.py :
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
ECART_VERT = 60          # « vert franc » : composante verte au moins 60 au-dessus de la rouge

logo = Image.open(LOGO).convert('RGBA')
pixels = np.array(logo).astype(int)
rouge, vert, bleu, opacite = (pixels[..., i] for i in range(4))

# Les parties d'un vert franc (vert nettement au-dessus du rouge), puis
# leurs morceaux séparés ; on garde les deux plus grands, remplis.
vert_franc = (vert - rouge > ECART_VERT) & (opacite > 128)
morceaux, nombre = ndimage.label(vert_franc)
tailles = ndimage.sum(vert_franc, morceaux, range(1, nombre + 1))
deux_grands = [ndimage.binary_fill_holes(morceaux == k + 1) for k in np.argsort(tailles)[::-1][:2]]
tau = min(deux_grands, key=np.sum)
galet = ndimage.binary_fill_holes(opacite > 128)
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
