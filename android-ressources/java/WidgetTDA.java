package io.github.madixsanzeu.tda;

// =====================================================================
// WidgetTDA — le widget d'écran d'accueil (3 cases × 2, redimensionnable).
// Il affiche le nom de l'appli et le NOMBRE de tâches à faire maintenant,
// JAMAIS leurs titres (confidentialité : il faut ouvrir l'appli pour
// les voir). Le toucher ouvre l'appli.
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

    static void dessiner(Context contexte, AppWidgetManager gestionnaire, int id) {
        SharedPreferences reglages = contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
        int nombre = reglages.getInt("nombre", -1);
        String nom = reglages.getString("nom", "Tout Dans l'Agenda");

        RemoteViews vue = new RemoteViews(contexte.getPackageName(), R.layout.widget_tda);
        vue.setTextViewText(R.id.widget_nom, nom);
        vue.setTextViewText(R.id.widget_texte, texte(nombre));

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
