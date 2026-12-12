package io.github.madixsanzeu.tda;

// =====================================================================
// TacheDuMomentTDA — la notification « tâche du moment », VIVANTE même
// appli fermée.
// ---------------------------------------------------------------------
// C'est un « récepteur » Android (BroadcastReceiver) : un petit morceau
// de Java qu'Android réveille, même quand l'appli est fermée, quand :
//   - l'ALARME sonne : une nouvelle étape du programme commence (autre
//     tâche du moment), ou c'est l'heure de faire revenir la notification
//     après un balayage ;
//   - la notification est BALAYÉE (Android 14 et plus ne permet plus de
//     l'interdire) : on la fera revenir après le délai choisi dans ⚙️ ;
//   - un BOUTON est appuyé (▶️ Je commence, ✅ C'est fait) : on le note
//     dans la file d'attente (ProgrammeTDA) SANS ouvrir l'appli, et on
//     met tout de suite la notification et le widget à jour ;
//   - le téléphone REDÉMARRE ou l'appli est MISE À JOUR : Android efface
//     alors les alarmes, il faut les reprogrammer.
//
// UNE SEULE NOTIFICATION (depuis tda-v51, demande de Max du 09/12) : les
// RAPPELS des tâches (« Dans 15 min », « C'est l'heure ! »…) passent aussi
// par ici. À leur heure, le rappel prend la place de la tâche du moment
// (il sonne une fois), puis la tâche du moment revient en silence après
// 1 min (réglable dans ⚙️ → 🛠 Développement), ou dès qu'on appuie sur un
// bouton ou qu'on balaie. Voir ProgrammeTDA (choisirRappel).
//
// Le contenu (quelle tâche, quel titre) vient du programme calculé par
// l'appli : voir ProgrammeTDA.java et js/programme.js.
// =====================================================================

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONObject;

public class TacheDuMomentTDA extends BroadcastReceiver {

    static final int ID_NOTIFICATION = 2;          // même numéro que dans js/natif.js (réservé)
    static final String CANAL = "en-cours";        // même canal que dans js/natif.js
    static final String CANAL_RAPPELS = "rappels";  // le canal des rappels (son, vibration), comme dans js/natif.js
    // Les « messages » que ce récepteur sait traiter :
    static final String ALARME = "io.github.madixsanzeu.tda.ALARME";
    static final String BALAYEE = "io.github.madixsanzeu.tda.BALAYEE";
    static final String COMMENCER = "io.github.madixsanzeu.tda.COMMENCER";
    static final String FAIRE = "io.github.madixsanzeu.tda.FAIRE";

    @Override
    public void onReceive(Context contexte, Intent intent) {
        String action = intent.getAction() == null ? "" : intent.getAction();
        String tacheId = intent.getStringExtra("tacheId");
        switch (action) {
            case BALAYEE:
                ProgrammeTDA.rappelVu(contexte);
                quandBalayee(contexte);
                break;
            case COMMENCER:
                ProgrammeTDA.rappelVu(contexte);
                ProgrammeTDA.noterAction(contexte, "commencer", tacheId, intent.getStringExtra("titre"));
                oublierBalayage(contexte);
                break;
            case FAIRE:
                ProgrammeTDA.rappelVu(contexte);
                ProgrammeTDA.noterAction(contexte, "faire", tacheId, null);
                retirerRappelsAffiches(contexte, tacheId);
                oublierBalayage(contexte);
                break;
            default:
                // ALARME, redémarrage du téléphone, mise à jour de l'appli
                break;
        }
        toutMettreAJour(contexte);
    }

    /* ---------- Tout redessiner (notification + widget) et reprogrammer l'alarme ---------- */
    // Chaque étape est protégée À PART (tda-v53) : avant, un plantage de la
    // notification empêchait aussi le widget d'être redessiné et l'alarme
    // suivante d'être programmée (widget figé appli fermée).
    static void toutMettreAJour(Context contexte) {
        try {
            afficher(contexte);
        } catch (Throwable e) {
            WidgetTDA.noterDessin(contexte, e);
        }
        WidgetTDA.toutRedessiner(contexte);   // incassable (voir WidgetTDA.dessiner)
        try {
            programmerAlarme(contexte);
        } catch (Throwable e) {
            WidgetTDA.noterDessin(contexte, e);
        }
    }

    /* ---------- La notification ---------- */

    // Affiche (ou retire) la notification selon le programme et les réglages.
    static void afficher(Context contexte) {
        long maintenant = System.currentTimeMillis();
        JSONObject p = ProgrammeTDA.programme(contexte);
        ProgrammeTDA.Contenu c = ProgrammeTDA.contenuActuel(contexte, maintenant);
        NotificationManagerCompat gestionnaire = NotificationManagerCompat.from(contexte);
        if (p == null || c == null) {
            gestionnaire.cancel(ID_NOTIFICATION);
            return;
        }
        // Un RAPPEL arrivé, pas encore vu : il passe avant tout le reste
        JSONObject rappel = ProgrammeTDA.rappelActuel(contexte, p, c, maintenant);
        if (rappel != null) {
            afficherRappel(contexte, p, rappel);
            return;
        }
        android.content.SharedPreferences r = ProgrammeTDA.reglages(contexte);
        // Le rappel vient de s'effacer : la tâche du moment revient SANS son
        boolean apresRappel = r.getBoolean("rappelAffiche", false);
        r.edit().remove("rappelAffiche").apply();
        if (!p.optBoolean("actif", true) || c.tacheId == null) {
            gestionnaire.cancel(ID_NOTIFICATION);   // option coupée, ou plus rien à faire
            return;
        }
        // Balayée il y a peu : on attend la fin du délai choisi dans ⚙️…
        // … ou (« À la prochaine tâche ») que la tâche du moment change.
        String balayee = r.getString("balayee", null);
        if (r.getLong("retourA", 0) > maintenant || (balayee != null && balayee.equals(c.cle()))) {
            if (apresRappel) gestionnaire.cancel(ID_NOTIFICATION);   // le rappel affiché ne reste pas
            return;
        }
        boolean revient = balayee != null || r.getBoolean("aRevenir", false);
        r.edit().remove("balayee").remove("retourA").remove("aRevenir").apply();
        preparerCanal(contexte);
        try {
            gestionnaire.notify(ID_NOTIFICATION, construire(contexte, p, c, apresRappel || (revient && !estAffichee(contexte))));
        } catch (SecurityException e) {
            // Notifications refusées par la personne : rien à afficher.
        }
    }

    // Affiche un RAPPEL à la place de la tâche du moment (même numéro : il
    // n'y a toujours qu'une notification). Il sonne UNE fois : s'il est
    // redessiné ensuite (autre mise à jour), il reste silencieux.
    static void afficherRappel(Context contexte, JSONObject p, JSONObject rappel) {
        android.content.SharedPreferences r = ProgrammeTDA.reglages(contexte);
        long quand = rappel.optLong("quand");
        boolean sonner = r.getLong("rappelSonne", 0) != quand;
        r.edit().putLong("rappelSonne", quand).putBoolean("rappelAffiche", true).apply();
        preparerCanalRappels(contexte);
        NotificationManagerCompat gestionnaire = NotificationManagerCompat.from(contexte);
        try {
            // Nouveau rappel : on retire d'abord l'ancienne notification, pour
            // que le rappel « surgisse » en haut de l'écran (une simple mise à
            // jour, Android ne la montre pas).
            if (sonner) gestionnaire.cancel(ID_NOTIFICATION);
            gestionnaire.notify(ID_NOTIFICATION, construireRappel(contexte, p, rappel, !sonner));
        } catch (SecurityException e) {
            // Notifications refusées par la personne : rien à afficher.
        }
    }

    // La notification d'un rappel : « 🔔 Dans 15 min » / « Ranger » (nom sur la 2ᵉ ligne), avec
    // les boutons de SA tâche (sans ouvrir l'appli).
    static android.app.Notification construireRappel(Context contexte, JSONObject p, JSONObject rappel, boolean silencieuse) {
        JSONObject t = p.optJSONObject("textes");
        if (t == null) t = new JSONObject();
        String id = rappel.optString("id");
        // Titre noté avec « Je commence » (pour la tâche du moment ensuite),
        // seulement si la personne n'a pas masqué le nom des tâches (⚙️).
        String nom = p.optBoolean("afficherTitres", true) ? rappel.optString("nom", null) : null;
        return new NotificationCompat.Builder(contexte, CANAL_RAPPELS)
                .setSmallIcon(R.drawable.ic_stat_tda)
                .setLargeIcon(BitmapFactory.decodeResource(contexte.getResources(), R.drawable.ic_notif_logo))
                .setContentTitle(rappel.optString("titre", ""))
                .setContentText(rappel.optString("texte", ""))
                .setStyle(enEntier(rappel.optString("titre", ""), rappel.optString("texte", "")))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setAutoCancel(false)
                .setOnlyAlertOnce(true)
                .setSilent(silencieuse)
                .setContentIntent(ouvrirAppli(contexte))
                .setDeleteIntent(message(contexte, BALAYEE, null, null, 1))
                .addAction(0, t.optString("BOUTON_COMMENCER", "▶️ Je commence"), message(contexte, COMMENCER, id, nom, 2))
                .addAction(0, t.optString("BOUTON_FAIT", "✅ C'est fait"), message(contexte, FAIRE, id, null, 3))
                .build();
    }

    // La notification est-elle encore à l'écran ?
    static boolean estAffichee(Context contexte) {
        NotificationManager nm = (NotificationManager) contexte.getSystemService(Context.NOTIFICATION_SERVICE);
        for (StatusBarNotification n : nm.getActiveNotifications()) {
            if (n.getId() == ID_NOTIFICATION) return true;
        }
        return false;
    }

    // Fabrique la notification. "silencieuse" : elle revient après un
    // balayage → sans son (sinon ce serait vite « rageant »).
    static android.app.Notification construire(Context contexte, JSONObject p, ProgrammeTDA.Contenu c, boolean silencieuse) {
        JSONObject t = p.optJSONObject("textes");
        if (t == null) t = new JSONObject();
        // Nom visible : 1ʳᵉ ligne « 🎯 C'est la tâche du moment », NOM sur la
        // 2ᵉ ligne (choix de Max, 12/12 : écriture plus fine = plus de lettres
        // visibles repliée ; dépliée, le nom est en entier).
        // Nom masqué (⚙️) : « 🎯 Une tâche t'attend » / « C'est la tâche du moment ».
        String titre, texte;
        if (c.titre != null) {
            titre = c.commencee ? t.optString("TITRE_EN_COURS", "▶️ En cours : continue 💪") : t.optString("TITRE_DU_MOMENT", "🎯 C'est la tâche du moment");
            texte = c.titre;
        } else {
            titre = c.commencee ? t.optString("TITRE_EN_COURS_MASQUE", "▶️ Une tâche en cours") : t.optString("TITRE_DU_MOMENT_MASQUE", "🎯 Une tâche t'attend");
            texte = c.commencee ? t.optString("TEXTE_EN_COURS", "") : t.optString("TEXTE_DU_MOMENT", "");
        }
        NotificationCompat.Builder b = new NotificationCompat.Builder(contexte, CANAL)
                .setSmallIcon(R.drawable.ic_stat_tda)
                .setLargeIcon(BitmapFactory.decodeResource(contexte.getResources(), R.drawable.ic_notif_logo))
                .setContentTitle(titre)
                .setContentText(texte)
                .setStyle(enEntier(titre, texte))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)   // contenu caché écran verrouillé
                .setOngoing(true)              // « fixe » (Android 14+ la laisse balayer quand même)
                .setAutoCancel(false)
                .setOnlyAlertOnce(true)        // une mise à jour ne re-sonne pas
                .setSilent(silencieuse)
                .setContentIntent(ouvrirAppli(contexte))
                .setDeleteIntent(message(contexte, BALAYEE, null, null, 1));
        if (!c.commencee) {
            b.addAction(0, t.optString("BOUTON_COMMENCER", "▶️ Je commence"), message(contexte, COMMENCER, c.tacheId, c.titre, 2));
        }
        b.addAction(0, t.optString("BOUTON_FAIT", "✅ C'est fait"), message(contexte, FAIRE, c.tacheId, null, 3));
        return b.build();
    }

    // Le nom de la tâche EN ENTIER (demande de Max, 09/12). Repliée, Android
    // ne montre qu'une ligne de texte (règle d'Android) ; dépliée (flèche ⌄
    // ou glisser vers le bas), le style « grand texte » affiche le texte (le
    // nom, depuis tda-v55) sur plusieurs lignes.
    static NotificationCompat.BigTextStyle enEntier(String titre, String texte) {
        return new NotificationCompat.BigTextStyle().setBigContentTitle(titre).bigText(texte);
    }

    // Le canal « Tâche du moment » (déjà créé par l'appli ; on le recrée au
    // cas où le téléphone redémarre avant la première ouverture). Android
    // ne change rien s'il existe déjà.
    static void preparerCanal(Context contexte) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel canal = new NotificationChannel(CANAL, "Tâche du moment", NotificationManager.IMPORTANCE_HIGH);
        canal.setDescription("La tâche en cours, toujours sous la main");
        canal.enableVibration(false);
        canal.setLockscreenVisibility(android.app.Notification.VISIBILITY_PRIVATE);
        contexte.getSystemService(NotificationManager.class).createNotificationChannel(canal);
    }

    // Le canal « Rappels » (son, vibration ; déjà créé par l'appli, recréé au
    // cas où le téléphone redémarre avant la première ouverture).
    static void preparerCanalRappels(Context contexte) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel canal = new NotificationChannel(CANAL_RAPPELS, "Rappels", NotificationManager.IMPORTANCE_HIGH);
        canal.setDescription("Les rappels de tes tâches");
        canal.enableVibration(true);
        contexte.getSystemService(NotificationManager.class).createNotificationChannel(canal);
    }

    // Toucher la notification = ouvrir l'appli.
    static PendingIntent ouvrirAppli(Context contexte) {
        Intent ouvrir = contexte.getPackageManager().getLaunchIntentForPackage(contexte.getPackageName());
        return PendingIntent.getActivity(contexte, 0, ouvrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // Un « message » pour ce récepteur (bouton, balayage, alarme).
    // "numero" distingue les messages entre eux pour Android.
    static PendingIntent message(Context contexte, String action, String tacheId, String titre, int numero) {
        Intent intent = new Intent(contexte, TacheDuMomentTDA.class).setAction(action);
        if (tacheId != null) intent.putExtra("tacheId", tacheId);
        if (titre != null) intent.putExtra("titre", titre);
        return PendingIntent.getBroadcast(contexte, numero, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /* ---------- Balayée : elle reviendra ---------- */

    // Délai choisi dans ⚙️ (retourSecondes) : 0 = tout de suite,
    // 10 / 30 = après ce nombre de secondes, -1 = à la prochaine tâche.
    static void quandBalayee(Context contexte) {
        JSONObject p = ProgrammeTDA.programme(contexte);
        ProgrammeTDA.Contenu c = ProgrammeTDA.contenuActuel(contexte, System.currentTimeMillis());
        if (p == null || c == null) return;
        int secondes = p.optInt("retourSecondes", 10);
        android.content.SharedPreferences.Editor e = ProgrammeTDA.reglages(contexte).edit();
        if (secondes < 0) e.putString("balayee", c.cle());
        else e.putLong("retourA", System.currentTimeMillis() + secondes * 1000L).putBoolean("aRevenir", true);
        e.apply();
    }

    // Un bouton appuyé = la personne s'en occupe : on oublie le balayage.
    static void oublierBalayage(Context contexte) {
        ProgrammeTDA.reglages(contexte).edit().remove("balayee").remove("retourA").apply();
    }

    // « C'est fait » : on retire aussi les rappels de cette tâche déjà
    // affichés (« Dans 15 min… »), qui n'ont plus lieu d'être. Leurs
    // numéros sont calculés comme dans js/natif.js (fonction numero).
    // Ceux encore PROGRAMMÉS pour plus tard ne peuvent pas être annulés
    // d'ici : ils le seront à la prochaine ouverture de l'appli.
    static void retirerRappelsAffiches(Context contexte, String tacheId) {
        if (tacheId == null) return;
        NotificationManagerCompat gestionnaire = NotificationManagerCompat.from(contexte);
        JSONObject p = ProgrammeTDA.programme(contexte);
        JSONArray suffixes = p == null ? null : p.optJSONArray("suffixesRappels");
        gestionnaire.cancel(numero(tacheId));
        for (int i = 0; suffixes != null && i < suffixes.length(); i++) {
            gestionnaire.cancel(numero(tacheId + suffixes.optString(i)));
        }
    }

    // Copie exacte de numero() de js/natif.js (mêmes calculs sur 32 bits).
    static int numero(String texte) {
        int h = 0;
        for (int i = 0; i < texte.length(); i++) h = h * 31 + texte.charAt(i);
        return (int) (Math.abs((long) h) % 2000000000L + 3);
    }

    /* ---------- L'alarme : la prochaine fois qu'il faut tout redessiner ---------- */

    // La plus proche entre : la prochaine étape du programme, le prochain
    // rappel (ou la fin du rappel affiché), et le retour après un balayage.
    // Une seule alarme à la fois (numéro 4).
    static void programmerAlarme(Context contexte) {
        long maintenant = System.currentTimeMillis();
        long prochaine = ProgrammeTDA.prochainChangement(contexte, maintenant);
        long rappel = ProgrammeTDA.prochainRappel(contexte, maintenant);
        if (rappel > maintenant && (prochaine < 0 || rappel < prochaine)) prochaine = rappel;
        long retour = ProgrammeTDA.reglages(contexte).getLong("retourA", 0);
        if (retour > maintenant && (prochaine < 0 || retour < prochaine)) prochaine = retour;
        AlarmManager alarmes = (AlarmManager) contexte.getSystemService(Context.ALARM_SERVICE);
        PendingIntent reveil = message(contexte, ALARME, null, null, 4);
        if (prochaine < 0) {
            alarmes.cancel(reveil);
            return;
        }
        // À la minute près si Android le permet (autorisation déjà demandée
        // pour les rappels) ; sinon Android peut décaler de quelques minutes.
        boolean exacte = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmes.canScheduleExactAlarms();
        if (exacte) alarmes.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, prochaine, reveil);
        else alarmes.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, prochaine, reveil);
    }
}
