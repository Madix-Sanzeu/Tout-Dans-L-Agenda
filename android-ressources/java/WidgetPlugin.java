package io.github.madixsanzeu.tda;

// =====================================================================
// WidgetPlugin — le pont entre le JavaScript et le widget.
// js/natif.js appelle : WidgetTDA.mettreAJour({ nombre, nom, agenda, priorites })
// (agenda = texte JSON [{ quand, titre }], voir js/agenda.js, pourWidget).
// On range ces valeurs, puis on redessine le widget.
// =====================================================================

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetTDA")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void mettreAJour(PluginCall appel) {
        Integer nombre = appel.getInt("nombre", 0);
        String nom = appel.getString("nom", "Tout Dans l'Agenda");
        String agenda = appel.getString("agenda", "[]");
        String priorites = appel.getString("priorites", "[]");
        getContext().getSharedPreferences(WidgetTDA.FICHIER, Context.MODE_PRIVATE)
                .edit()
                .putInt("nombre", nombre == null ? 0 : nombre)
                .putString("nom", nom)
                .putString("agenda", agenda == null ? "[]" : agenda)
                .putString("priorites", priorites == null ? "[]" : priorites)
                .apply();
        WidgetTDA.toutRedessiner(getContext());
        appel.resolve();
    }
}
