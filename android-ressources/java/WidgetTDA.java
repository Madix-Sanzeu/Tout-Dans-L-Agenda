package io.github.madixsanzeu.tda;

// =====================================================================
// WidgetTDA — le widget d'écran d'accueil (4 cases × 3 par défaut, redimensionnable).
// Il affiche le nom de l'appli, une pastille avec le NOMBRE de tâches à faire
// maintenant, une carte « 🎯 À faire » (les premières tâches DANS L'ORDRE DE
// PRIORITÉ de l'appli) et l'AGENDA des 3 prochains jours : une carte par jour, une
// petite étiquette par tâche (icône + heure ; titre seulement si la personne
// l'a choisi dans les réglages de l'appli). Le toucher ouvre l'appli.
// Rien du suivi du cycle n'est jamais envoyé au widget.
//
// Le nombre est écrit par l'appli (WidgetPlugin, appelé par js/natif.js)
// dans un petit fichier de réglages Android ("SharedPreferences"), et
// relu ici. Android redessine aussi le widget environ toutes les 30 min.
// Depuis tda-v45 : le NOMBRE et la carte « 🎯 À faire » viennent du
// PROGRAMME calculé d'avance (ProgrammeTDA) quand il existe : ils changent
// donc au bon moment même appli fermée (redessinés par TacheDuMomentTDA),
// et les tâches cochées depuis la notification disparaissent tout de suite.
// Apparence : res/layout/widget_tda.xml (copié depuis android-ressources/widget).
// =====================================================================

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class WidgetTDA extends AppWidgetProvider {

    static final String FICHIER = "widget_tda";   // nom du fichier de réglages partagé avec WidgetPlugin

    @Override
    public void onUpdate(Context contexte, AppWidgetManager gestionnaire, int[] ids) {
        for (int id : ids) dessiner(contexte, gestionnaire, id);
    }

    // Au plus 3 tâches visibles par jour ; au-delà, « + 2 autres ».
    static final int VISIBLES_PAR_JOUR = 3;

    // La pastille de l'en-tête (-1 = l'appli n'a encore rien écrit).
    static String texte(int nombre) {
        if (nombre < 0) return "Ouvre l'appli";
        if (nombre == 0) return "🎉 Tout est calme";
        return "👉 " + nombre + " à faire";
    }

    // Minuit du jour "jour" (0 = aujourd'hui)
    static Calendar debutDuJour(int jour) {
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        c.add(Calendar.DAY_OF_MONTH, jour);
        return c;
    }

    // L'en-tête d'une carte : "Aujourd'hui", "Demain", puis "Mer. 2"
    static String entete(int jour) {
        if (jour == 0) return "Aujourd'hui";
        if (jour == 1) return "Demain";
        Calendar c = debutDuJour(jour);
        String[] noms = { "Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam." };
        return noms[c.get(Calendar.DAY_OF_WEEK) - 1] + " " + c.get(Calendar.DAY_OF_MONTH);
    }

    // Les tâches à venir d'un jour (0 = aujourd'hui), dans l'ordre.
    // Les heures déjà passées sont retirées ici : comme Android redessine le
    // widget toutes les 30 min, il reste à jour même sans ouvrir l'appli.
    static List<JSONObject> taches(String json, int jour, Set<String> faites) {
        List<JSONObject> resultat = new ArrayList<>();
        try {
            JSONArray liste = new JSONArray(json == null ? "[]" : json);
            long maintenant = System.currentTimeMillis();
            long debut = debutDuJour(jour).getTimeInMillis();
            long fin = debutDuJour(jour + 1).getTimeInMillis();
            for (int i = 0; i < liste.length(); i++) {
                JSONObject element = liste.getJSONObject(i);
                long quand = element.getLong("quand");
                if (quand < maintenant || quand < debut || quand >= fin) continue;
                // Cochée depuis la notification (appli fermée) : on retire sa
                // date actuelle, mais pas les dates SUIVANTES d'une tâche
                // récurrente (icône 🔁), qui restent à faire.
                boolean suivante = "🔁".equals(element.optString("icone"));
                if (!suivante && faites.contains(element.optString("id", ""))) continue;
                resultat.add(element);
            }
        } catch (Exception e) {
            // Données illisibles : on affiche simplement le jour vide.
        }
        return resultat;
    }

    // « 🔔 14:30 » : l'icône du type de tâche (📅 échéance, 🔔 rappel, 🔁 récurrente) + l'heure
    static String heure(JSONObject element) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(element.optLong("quand", 0));
        String icone = element.optString("icone", "🔔");
        return icone + " " + String.format(Locale.FRANCE, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE));
    }

    // Remplit la carte d'un jour avec ses tâches (petites étiquettes).
    static void remplirJour(Context contexte, RemoteViews vue, int idListe, String json, int jour, boolean pret, Set<String> faites) {
        vue.removeAllViews(idListe);
        if (!pret) return;
        List<JSONObject> liste = taches(json, jour, faites);
        if (liste.isEmpty()) {
            RemoteViews note = new RemoteViews(contexte.getPackageName(), R.layout.widget_note);
            note.setTextViewText(R.id.widget_note, jour == 0 ? "🌿 Libre !" : "🌿 Rien de prévu");
            vue.addView(idListe, note);
            return;
        }
        for (int i = 0; i < Math.min(liste.size(), VISIBLES_PAR_JOUR); i++) {
            JSONObject element = liste.get(i);
            RemoteViews puce = new RemoteViews(contexte.getPackageName(), R.layout.widget_tache);
            puce.setTextViewText(R.id.widget_tache_heure, heure(element));
            if (element.isNull("titre")) {
                // Titres masqués (réglage par défaut) : seulement l'heure
                puce.setViewVisibility(R.id.widget_tache_titre, View.GONE);
            } else {
                puce.setTextViewText(R.id.widget_tache_titre, element.optString("titre", ""));
            }
            vue.addView(idListe, puce);
        }
        if (liste.size() > VISIBLES_PAR_JOUR) {
            RemoteViews note = new RemoteViews(contexte.getPackageName(), R.layout.widget_note);
            int reste = liste.size() - VISIBLES_PAR_JOUR;
            note.setTextViewText(R.id.widget_note, "+ " + reste + (reste > 1 ? " autres" : " autre"));
            vue.addView(idListe, note);
        }
    }

    // La carte « 🎯 À faire » : les premières tâches dans l'ordre de priorité
    // de l'appli, numérotées (1, 2, 3…). Sans titre : le nom de la case.
    static void remplirPriorites(Context contexte, RemoteViews vue, String json, boolean pret) {
        vue.removeAllViews(R.id.widget_priorites);
        if (!pret) return;
        int nombre = 0;
        try {
            JSONArray liste = new JSONArray(json == null ? "[]" : json);
            nombre = liste.length();
            for (int i = 0; i < liste.length(); i++) {
                JSONObject element = liste.getJSONObject(i);
                RemoteViews puce = new RemoteViews(contexte.getPackageName(), R.layout.widget_tache);
                puce.setTextViewText(R.id.widget_tache_heure, (i + 1) + "  " + element.optString("emoji", ""));
                String titre = element.isNull("titre") ? element.optString("nom", "") : element.optString("titre", "");
                puce.setTextViewText(R.id.widget_tache_titre, titre);
                vue.addView(R.id.widget_priorites, puce);
            }
        } catch (Exception e) {
            nombre = 0;
        }
        if (nombre == 0) {
            RemoteViews note = new RemoteViews(contexte.getPackageName(), R.layout.widget_note);
            note.setTextViewText(R.id.widget_note, "🎉 Rien maintenant");
            note.setTextColor(R.id.widget_note, 0xFFFFFFFF);   // blanc : lisible sur la carte vert foncé
            vue.addView(R.id.widget_priorites, note);
        }
    }

    // Dessine UN widget. INCASSABLE (tda-v53, bug du 12/12 : le widget restait
    // vide, avec seulement « 🎯 À faire ») : si le dessin complet plante, on
    // note le souci (visible dans ⚙️ → 🛠 Développement) et on dessine quand
    // même une version simple (nom, pastille, jours). Sans ça, Android garde
    // la mise en page de départ, vide, et le widget ne bouge plus.
    static void dessiner(Context contexte, AppWidgetManager gestionnaire, int id) {
        RemoteViews vue;
        try {
            vue = vueComplete(contexte);
            noterDessin(contexte, null);
        } catch (Throwable e) {
            noterDessin(contexte, e);
            vue = vueDeSecours(contexte);
        }
        try {
            gestionnaire.updateAppWidget(id, vue);
        } catch (Throwable e) {
            // Refusé par Android (ou par le lanceur) : on le note aussi
            noterDessin(contexte, e);
        }
    }

    // Le contenu ACTUEL : celui de l'appli (fichier de réglages du widget),
    // corrigé par le programme de la tâche du moment s'il existe (plus à jour).
    // Un programme illisible ne doit pas empêcher le widget de s'afficher.
    static ProgrammeTDA.Contenu contenuDuProgramme(Context contexte) {
        try {
            return ProgrammeTDA.contenuActuel(contexte, System.currentTimeMillis());
        } catch (Throwable e) {
            noterDessin(contexte, e);
            return null;
        }
    }

    // Le widget complet : pastille, carte « 🎯 À faire », 3 jours.
    static RemoteViews vueComplete(Context contexte) {
        SharedPreferences reglages = contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
        int nombre = reglages.getInt("nombre", -1);
        String json = reglages.getString("agenda", "[]");
        String priorites = reglages.getString("priorites", "[]");
        ProgrammeTDA.Contenu contenu = contenuDuProgramme(contexte);
        Set<String> faites = new HashSet<>();
        if (contenu != null && nombre >= 0) {
            nombre = contenu.nombre;
            JSONArray liste = new JSONArray();
            for (JSONObject element : contenu.priorites) liste.put(element);
            priorites = liste.toString();
            faites.addAll(contenu.faites);
        }

        RemoteViews vue = vueDeBase(contexte, nombre);
        remplirPriorites(contexte, vue, priorites, nombre >= 0);
        int[] listes = { R.id.widget_liste0, R.id.widget_liste1, R.id.widget_liste2 };
        for (int jour = 0; jour < 3; jour++) {
            remplirJour(contexte, vue, listes[jour], json, jour, nombre >= 0, faites);
        }
        return vue;
    }

    // La version simple, en cas de souci : nom, « Ouvre l'appli », jours.
    static RemoteViews vueDeSecours(Context contexte) {
        return vueDeBase(contexte, -1);
    }

    // Ce qui ne peut pas planter : nom, pastille, en-têtes des jours, toucher = ouvrir l'appli.
    static RemoteViews vueDeBase(Context contexte, int nombre) {
        SharedPreferences reglages = contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
        RemoteViews vue = new RemoteViews(contexte.getPackageName(), R.layout.widget_tda);
        vue.setTextViewText(R.id.widget_nom, reglages.getString("nom", "Tout Dans l'Agenda"));
        vue.setTextViewText(R.id.widget_texte, texte(nombre));
        int[] entetes = { R.id.widget_jour0, R.id.widget_jour1, R.id.widget_jour2 };
        for (int jour = 0; jour < 3; jour++) vue.setTextViewText(entetes[jour], entete(jour));
        Intent ouvrir = contexte.getPackageManager().getLaunchIntentForPackage(contexte.getPackageName());
        if (ouvrir != null) {
            PendingIntent action = PendingIntent.getActivity(contexte, 0, ouvrir,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            vue.setOnClickPendingIntent(R.id.widget_racine, action);
        }
        return vue;
    }

    /* ---------- Diagnostic (affiché dans ⚙️ → 🛠 Développement) ----------
       dessineLe : heure (ms) du dernier dessin réussi ;
       souci / souciLe : le dernier plantage (type, message, endroit dans le code). */
    static void noterDessin(Context contexte, Throwable souci) {
        try {
            SharedPreferences.Editor e = contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE).edit();
            if (souci == null) e.putLong("dessineLe", System.currentTimeMillis());
            else e.putString("souci", decrire(souci)).putLong("souciLe", System.currentTimeMillis());
            e.apply();
        } catch (Throwable ignore) {
            // Le diagnostic ne doit jamais faire planter le widget.
        }
    }

    // « NullPointerException: … @ WidgetTDA.remplirJour:123 » (les 3 premiers endroits).
    static String decrire(Throwable souci) {
        StringBuilder texte = new StringBuilder(souci.getClass().getSimpleName() + ": " + souci.getMessage());
        StackTraceElement[] pile = souci.getStackTrace();
        for (int i = 0; i < Math.min(3, pile.length); i++) {
            texte.append(" @ ").append(pile[i].getClassName().replace("io.github.madixsanzeu.tda.", ""))
                 .append('.').append(pile[i].getMethodName()).append(':').append(pile[i].getLineNumber());
        }
        return texte.toString();
    }

    // Nombre de widgets posés sur l'écran d'accueil (pour le diagnostic).
    static int nombreDeWidgets(Context contexte) {
        AppWidgetManager gestionnaire = AppWidgetManager.getInstance(contexte);
        return gestionnaire.getAppWidgetIds(new ComponentName(contexte, WidgetTDA.class)).length;
    }

    // Redessine tous les widgets posés sur l'écran d'accueil.
    static void toutRedessiner(Context contexte) {
        AppWidgetManager gestionnaire = AppWidgetManager.getInstance(contexte);
        int[] ids = gestionnaire.getAppWidgetIds(new ComponentName(contexte, WidgetTDA.class));
        for (int id : ids) dessiner(contexte, gestionnaire, id);
    }
}
