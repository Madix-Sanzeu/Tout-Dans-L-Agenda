# =====================================================================
# fabriquer-icones-appli.py — L'ICÔNE DE L'APPLI, À TOUTES LES TAILLES
# ---------------------------------------------------------------------
# Part de logo/logo-tda-original.png (l'image exacte fournie par Max,
# fond transparent) et fabrique :
#   1. logo/logo-tda.png : la même image, recadrée au plus près du galet
#      et posée au centre d'un carré de 1024 × 1024 (fond transparent) ;
#   2. icone.svg : ce logo glissé dans un SVG (utilisé par les pages HTML) ;
#   3. android-ressources/icones/ : l'icône Android en 5 tailles.
#
# ⚠️ L'image n'est JAMAIS retouchée : on la recadre et on la réduit, rien
# d'autre (consigne de Max : les détails ne doivent pas changer).
#
# Icône Android « adaptative » : le téléphone superpose un fond (blanc,
# values/ic_launcher_background.xml) et le logo (ic_launcher_foreground.png,
# 108 dp de côté). Il n'en montre que le disque central de 66 dp et peut le
# rogner en rond, en goutte… : le galet est donc réduit pour tenir ENTIER
# dans ce disque. ic_launcher.png / ic_launcher_round.png servent aux vieux
# Android (< 8) : carré arrondi blanc / rond blanc avec le logo dedans.
#
# À relancer si le logo change (Python 3 + Pillow, numpy) :
#   python3 logo/fabriquer-icones-appli.py
#   python3 logo/fabriquer-icones-notification.py
# puis augmenter VERSION dans js/config.js.
# =====================================================================
import base64
import io
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

RACINE = Path(__file__).resolve().parent.parent
ORIGINAL = RACINE / 'logo' / 'logo-tda-original.png'
LOGO = RACINE / 'logo' / 'logo-tda.png'
SVG = RACINE / 'icone.svg'
ICONES = RACINE / 'android-ressources' / 'icones'

COTE_LOGO = 1024          # côté de logo/logo-tda.png
MARGE_LOGO = 0.03         # petite marge autour du galet dans logo-tda.png
COTE_SVG = 256            # taille de l'image glissée dans icone.svg
SEUIL_VISIBLE = 8         # opacité (sur 255) en dessous de laquelle un pixel est invisible
DISQUE_SUR = 0.62         # part de l'icône Android toujours visible (66/108 ≈ 0,61, un peu de marge comprise)
DENSITES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
BLANC = (255, 255, 255, 255)


def recadrer(image):
    """Coupe les bords transparents : ne garde que ce qui se voit."""
    opacite = np.array(image)[..., 3]
    ys, xs = np.where(opacite > SEUIL_VISIBLE)
    return image.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def poser_au_centre(image, cote, taille_max):
    """Réduit l'image (proportions gardées) à taille_max et la centre dans un carré transparent."""
    echelle = taille_max / max(image.size)
    reduite = image.resize((round(image.width * echelle), round(image.height * echelle)), Image.LANCZOS)
    carre = Image.new('RGBA', (cote, cote), (0, 0, 0, 0))
    carre.alpha_composite(reduite, ((cote - reduite.width) // 2, (cote - reduite.height) // 2))
    return carre


def rayon_utile(image):
    """Distance entre le centre et le pixel visible le plus éloigné (pour tenir dans un disque)."""
    opacite = np.array(image)[..., 3]
    ys, xs = np.where(opacite > SEUIL_VISIBLE)
    cy, cx = (image.height - 1) / 2, (image.width - 1) / 2
    return np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2).max()


def tenir_dans_disque(logo, cote, part):
    """Logo centré dans un carré de `cote`, réduit pour tenir entièrement dans le disque central."""
    image = poser_au_centre(logo, cote, cote)
    echelle = (cote * part / 2) / rayon_utile(image)
    return poser_au_centre(logo, cote, cote * echelle)


def fond_avec_logo(logo, cote, rond):
    """Icône des vieux Android : fond blanc (rond ou carré arrondi) + logo dedans."""
    fond = Image.new('RGBA', (cote, cote), (0, 0, 0, 0))
    dessin = ImageDraw.Draw(fond)
    if rond:
        dessin.ellipse((0, 0, cote - 1, cote - 1), fill=BLANC)
    else:
        dessin.rounded_rectangle((0, 0, cote - 1, cote - 1), radius=cote // 6, fill=BLANC)
    fond.alpha_composite(tenir_dans_disque(logo, cote, 0.88 if rond else 0.92))
    return fond


def ecrire_svg(logo):
    tampon = io.BytesIO()
    logo.resize((COTE_SVG, COTE_SVG), Image.LANCZOS).save(tampon, 'PNG', optimize=True)
    donnees = base64.b64encode(tampon.getvalue()).decode('ascii')
    SVG.write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256">\n'
        '  <!-- Logo TDA : le τ dans son galet vert. C\'est l\'image logo/logo-tda.png (modèle exact),\n'
        '       glissée dans ce fichier par logo/fabriquer-icones-appli.py. -->\n'
        f'  <image width="256" height="256" xlink:href="data:image/png;base64,{donnees}"/>\n'
        '</svg>\n', encoding='utf-8')


galet = recadrer(Image.open(ORIGINAL).convert('RGBA'))
logo = poser_au_centre(galet, COTE_LOGO, COTE_LOGO * (1 - 2 * MARGE_LOGO))
logo.save(LOGO, optimize=True)
ecrire_svg(logo)

for densite, facteur in DENSITES.items():
    dossier = ICONES / f'mipmap-{densite}'
    dossier.mkdir(parents=True, exist_ok=True)
    tenir_dans_disque(galet, round(108 * facteur), DISQUE_SUR).save(dossier / 'ic_launcher_foreground.png')
    fond_avec_logo(galet, round(48 * facteur), rond=False).save(dossier / 'ic_launcher.png')
    fond_avec_logo(galet, round(48 * facteur), rond=True).save(dossier / 'ic_launcher_round.png')

print('Logo, icone.svg et icônes Android écrits.')
