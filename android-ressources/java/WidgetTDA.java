package io.github.madixsanzeu.tda;

// =====================================================================
// WidgetTDA — le widget d'écran d'accueil (3 cases × 2, redimensionnable).
// Il affiche le nom de l'appli, le NOMBRE de tâches à faire maintenant et
// l'AGENDA des 3 prochains jours, un jour par colonne (heures ; titres seulement si la
// personne l'a choisi dans les réglages de l'appli). Le toucher ouvre l'appli.
// Rien du suivi du cycle n'est jamais envoyé au widget.
//
// Le nombre est écrit par l'appli (WidgetPlugin, appelé par js/natif.js)
// dans un petit fichier de réglages Android ("SharedPreferences"), et
// relu ici. Android redessine aussi le widget environ toutes les 30 min.
// Apparence : res/layout/widget_tda.xml (copié depuis android-ressources/widget).
// =====================================================================

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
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

    // Le texte selon le nombre de tâches (-1 = l'appli n'a encore rien écrit).
    static String texte(int nombre) {
        if (nombre < 0) return "Ouvrir l'appli pour commencer";
        if (nombre == 0) return "Rien à faire maintenant 🎉";
        if (nombre == 1) return "1 tâche à faire maintenant";
        return nombre + " tâches à faire maintenant";
    }

    // L'agenda : une colonne par jour (0 = aujourd'hui, 1 = demain, 2 = après-demain),
    // une tâche par ligne ("14:30" puis le titre en dessous, s'il est affiché).
    // Les heures déjà passées sont retirées ici : comme Android redessine le
    // widget toutes les 30 min, il reste à jour même sans ouvrir l'appli.
    static String colonne(String json, int jour) {
        StringBuilder texte = new StringBuilder();
        try {
            JSONArray liste = new JSONArray(json == null ? "[]" : json);
            long maintenant = System.currentTimeMillis();
            Calendar debut = debutDuJour(jour);
            Calendar fin = debutDuJour(jour + 1);
            for (int i = 0; i < liste.length(); i++) {
                JSONObject element = liste.getJSONObject(i);
                long quand = element.getLong("quand");
                if (quand < maintenant || quand < debut.getTimeInMillis() || quand >= fin.getTimeInMillis()) continue;
                Calendar c = Calendar.getInstance();
                c.setTimeInMillis(quand);
                if (texte.length() > 0) texte.append("\n");
                texte.append(String.format(Locale.FRANCE, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE)));
                if (!element.isNull("titre")) texte.append("\n").append(element.optString("titre", ""));
            }
        } catch (Exception e) {
            return "";
        }
        return texte.length() == 0 ? "—" : texte.toString();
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

    // L'en-tête d'une colonne : "Aujourd'hui", "Demain", puis "mer. 2"
    static String entete(int jour) {
        if (jour == 0) return "Aujourd'hui";
        if (jour == 1) return "Demain";
        Calendar c = debutDuJour(jour);
        String[] noms = { "dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam." };
        return noms[c.get(Calendar.DAY_OF_WEEK) - 1] + " " + c.get(Calendar.DAY_OF_MONTH);
    }

    static void dessiner(Context contexte, AppWidgetManager gestionnaire, int id) {
        SharedPreferences reglages = contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
        int nombre = reglages.getInt("nombre", -1);
        String nom = reglages.getString("nom", "Tout Dans l'Agenda");
        String json = reglages.getString("agenda", "[]");

        RemoteViews vue = new RemoteViews(contexte.getPackageName(), R.layout.widget_tda);
        vue.setTextViewText(R.id.widget_nom, nom);
        vue.setTextViewText(R.id.widget_texte, texte(nombre));
        int[] entetes = { R.id.widget_jour0, R.id.widget_jour1, R.id.widget_jour2 };
        int[] colonnes = { R.id.widget_colonne0, R.id.widget_colonne1, R.id.widget_colonne2 };
        for (int jour = 0; jour < 3; jour++) {
            vue.setTextViewText(entetes[jour], entete(jour));
            vue.setTextViewText(colonnes[jour], nombre < 0 ? "" : colonne(json, jour));
        }

        // Toucher le widget = ouvrir l'appli
        Intent ouvrir = contexte.getPackageManager().getLaunchIntentForPackage(contexte.getPackageName());
        if (ouvrir != null) {
            PendingIntent action = PendingIntent.getActivity(contexte, 0, ouvrir,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            vue.setOnClickPendingIntent(R.id.widget_racine, action);
        }
        gestionnaire.updateAppWidget(id, vue);
    }

    // Redessine tous les widgets posés sur l'écran d'accueil.
    static void toutRedessiner(Context contexte) {
        AppWidgetManager gestionnaire = AppWidgetManager.getInstance(contexte);
        int[] ids = gestionnaire.getAppWidgetIds(new ComponentName(contexte, WidgetTDA.class));
        for (int id : ids) dessiner(contexte, gestionnaire, id);
    }
}
