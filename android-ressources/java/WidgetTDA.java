package io.github.madixsanzeu.tda;

// =====================================================================
// WidgetTDA — le widget d'écran d'accueil (3 cases × 2, redimensionnable).
// Il affiche le nom de l'appli, le NOMBRE de tâches à faire maintenant et
// l'AGENDA d'aujourd'hui et de demain (heures ; titres seulement si la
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

    // L'agenda : "Aujourd'hui" puis "Demain", une ligne par tâche ("14:30  Titre").
    // Les heures déjà passées sont retirées ici : comme Android redessine le
    // widget toutes les 30 min, il reste à jour même sans ouvrir l'appli.
    static String agenda(String json) {
        StringBuilder texte = new StringBuilder();
        try {
            JSONArray liste = new JSONArray(json == null ? "[]" : json);
            long maintenant = System.currentTimeMillis();
            Calendar finAujourdhui = Calendar.getInstance();
            finAujourdhui.set(Calendar.HOUR_OF_DAY, 23);
            finAujourdhui.set(Calendar.MINUTE, 59);
            finAujourdhui.set(Calendar.SECOND, 59);
            long limiteAujourdhui = finAujourdhui.getTimeInMillis();
            long limiteDemain = limiteAujourdhui + 24L * 60 * 60 * 1000;
            String section = "";
            for (int i = 0; i < liste.length(); i++) {
                JSONObject element = liste.getJSONObject(i);
                long quand = element.getLong("quand");
                if (quand < maintenant || quand > limiteDemain) continue;
                String jour = quand <= limiteAujourdhui ? "Aujourd'hui" : "Demain";
                if (!jour.equals(section)) {
                    if (texte.length() > 0) texte.append("\n");
                    texte.append(jour).append(" :");
                    section = jour;
                }
                Calendar c = Calendar.getInstance();
                c.setTimeInMillis(quand);
                String titre = element.isNull("titre") ? "Une tâche" : element.optString("titre", "Une tâche");
                texte.append("\n")
                     .append(String.format(Locale.FRANCE, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE)))
                     .append("  ").append(titre);
            }
        } catch (Exception e) {
            return "";
        }
        return texte.length() == 0 ? "Rien de prévu aujourd'hui ni demain" : texte.toString();
    }

    static void dessiner(Context contexte, AppWidgetManager gestionnaire, int id) {
        SharedPreferences reglages = contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
        int nombre = reglages.getInt("nombre", -1);
        String nom = reglages.getString("nom", "Tout Dans l'Agenda");
        String json = reglages.getString("agenda", "[]");

        RemoteViews vue = new RemoteViews(contexte.getPackageName(), R.layout.widget_tda);
        vue.setTextViewText(R.id.widget_nom, nom);
        vue.setTextViewText(R.id.widget_texte, texte(nombre));
        vue.setTextViewText(R.id.widget_agenda, nombre < 0 ? "" : agenda(json));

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
