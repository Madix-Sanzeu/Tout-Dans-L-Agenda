package io.github.madixsanzeu.tda;

// =====================================================================
// ReglagesPlugin — ouvrir les réglages de notifications de l'appli.
// js/natif.js appelle :
//   ReglagesTDA.ouvrirNotifications()  → { ouvert: true }
//
// Pourquoi : quand la personne a refusé (ou coupé) les notifications,
// Android n'affiche plus sa fenêtre « Autoriser les notifications ? ».
// La seule façon de les réactiver est d'aller dans les réglages du
// téléphone : on y emmène la personne directement, sur la page de TDA.
// =====================================================================

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ReglagesTDA")
public class ReglagesPlugin extends Plugin {

    @PluginMethod
    public void ouvrirNotifications(PluginCall appel) {
        String paquet = getContext().getPackageName();
        Intent intention;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            // Android 8 et plus : la page « Notifications » de l'appli.
            intention = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intention.putExtra(Settings.EXTRA_APP_PACKAGE, paquet);
        } else {
            // Plus ancien : la page « Infos sur l'appli ».
            intention = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intention.setData(Uri.parse("package:" + paquet));
        }
        intention.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(intention);
        } catch (Exception e) {
            // Certains téléphones refusent la page « Notifications » : on
            // se rabat sur « Infos sur l'appli » (on y trouve aussi Notifications).
            Intent secours = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            secours.setData(Uri.parse("package:" + paquet));
            secours.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(secours);
        }
        JSObject reponse = new JSObject();
        reponse.put("ouvert", true);
        appel.resolve(reponse);
    }
}
