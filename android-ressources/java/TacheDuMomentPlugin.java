package io.github.madixsanzeu.tda;

// =====================================================================
// TacheDuMomentPlugin — le pont entre le JavaScript et la notification
// « tâche du moment » (TacheDuMomentTDA). js/natif.js appelle :
//   - TacheDuMomentTDA.lireActions()  : renvoie les boutons appuyés sur
//     la notification appli fermée ({ actions: texte JSON }) ;
//   - TacheDuMomentTDA.programmer({ programme, actionsJusqua }) : range le
//     programme calculé d'avance (texte JSON, voir js/programme.js), puis
//     met tout à jour (notification, widget, alarme de la prochaine étape).
//     actionsJusqua (millisecondes) : les boutons appuyés jusqu'à cette
//     heure sont maintenant appliqués aux tâches par l'appli → on les
//     retire de la file. (On ne vide pas la file dès sa lecture : si
//     l'appli se fermait juste avant d'enregistrer, rien ne serait perdu.)
// =====================================================================

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TacheDuMomentTDA")
public class TacheDuMomentPlugin extends Plugin {

    @PluginMethod
    public void programmer(PluginCall appel) {
        String programme = appel.getString("programme", null);
        if (programme == null) {
            appel.reject("programme manquant");
            return;
        }
        ProgrammeTDA.reglages(getContext()).edit().putString("programme", programme).apply();
        Double jusqua = appel.getDouble("actionsJusqua");
        if (jusqua != null) ProgrammeTDA.oublierActions(getContext(), jusqua.longValue());
        TacheDuMomentTDA.toutMettreAJour(getContext());
        appel.resolve();
    }

    @PluginMethod
    public void lireActions(PluginCall appel) {
        String actions = ProgrammeTDA.actions(getContext()).toString();
        JSObject reponse = new JSObject();
        reponse.put("actions", actions);
        appel.resolve(reponse);
    }
}
