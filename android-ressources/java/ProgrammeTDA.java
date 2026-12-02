package io.github.madixsanzeu.tda;

// =====================================================================
// ProgrammeTDA — la MÉMOIRE de la « tâche du moment », appli fermée.
// ---------------------------------------------------------------------
// L'appli (js/programme.js) calcule d'avance, pour les 48 prochaines
// heures, quelle tâche sera « du moment » à chaque instant : ce sont les
// « étapes » du programme. Elle l'envoie ici (TacheDuMomentPlugin), en
// texte JSON, rangé dans un petit fichier de réglages Android.
//
// Ce fichier ne CALCULE pas les priorités (c'est le rôle du JavaScript) :
// il choisit seulement l'étape de l'heure actuelle, et y applique les
// boutons appuyés sur la notification appli fermée (« file d'attente »
// des actions : ▶️ Je commence, ✅ C'est fait). L'appli relit cette file
// à sa prochaine ouverture pour mettre les tâches à jour, puis la vide.
//
// Rien ici ne touche à l'écran : TacheDuMomentTDA (la notification) et
// WidgetTDA (le widget) s'en servent pour se dessiner.
// =====================================================================

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public class ProgrammeTDA {

    static final String FICHIER = "tache_du_moment";   // le fichier de réglages Android

    // Ce qu'il faut afficher MAINTENANT (notification + widget).
    static class Contenu {
        String tacheId;          // la tâche affichée dans la notification (null = rien à faire)
        String titre;            // son titre (null = noms masqués dans ⚙️)
        boolean commencee;       // ▶️ en cours ?
        int nombre;              // nombre de tâches du moment (pastille du widget)
        List<JSONObject> priorites = new ArrayList<>();   // carte « 🎯 À faire » : { emoji, nom, titre }
        Set<String> faites = new HashSet<>();             // cochées depuis la notification

        // Une « signature » du contenu : sert à savoir s'il a changé.
        String cle() {
            return tacheId == null ? "" : tacheId + "|" + commencee + "|" + titre;
        }
    }

    static SharedPreferences reglages(Context contexte) {
        return contexte.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
    }

    // Le programme envoyé par l'appli (null s'il n'y en a pas encore).
    static JSONObject programme(Context contexte) {
        try {
            String texte = reglages(contexte).getString("programme", null);
            return texte == null ? null : new JSONObject(texte);
        } catch (Exception e) {
            return null;   // illisible : on fait comme s'il n'y en avait pas
        }
    }

    // La file d'attente des boutons appuyés appli fermée.
    static JSONArray actions(Context contexte) {
        try {
            return new JSONArray(reglages(contexte).getString("actions", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    // Ajoute un appui de bouton à la file : { action, id, titre, quand }.
    static void noterAction(Context contexte, String action, String tacheId, String titre) {
        try {
            JSONArray liste = actions(contexte);
            JSONObject element = new JSONObject();
            element.put("action", action);
            element.put("id", tacheId);
            element.put("titre", titre == null ? JSONObject.NULL : titre);
            element.put("quand", System.currentTimeMillis());
            liste.put(element);
            reglages(contexte).edit().putString("actions", liste.toString()).apply();
        } catch (Exception e) {
            // Rien de grave : l'appli verra la tâche non cochée à l'ouverture.
        }
    }

    // Retire de la file les appuis jusqu'à "jusqua" (déjà appliqués par l'appli).
    static void oublierActions(Context contexte, long jusqua) {
        JSONArray restantes = new JSONArray();
        JSONArray liste = actions(contexte);
        for (int i = 0; i < liste.length(); i++) {
            JSONObject a = liste.optJSONObject(i);
            if (a != null && a.optLong("quand") > jusqua) restantes.put(a);
        }
        reglages(contexte).edit().putString("actions", restantes.toString()).apply();
    }

    // L'étape en cours : la dernière dont l'heure de début est passée.
    static JSONObject etapeActuelle(JSONArray etapes, long maintenant) {
        JSONObject choisie = etapes.optJSONObject(0);
        for (int i = 0; i < etapes.length(); i++) {
            JSONObject etape = etapes.optJSONObject(i);
            if (etape != null && etape.optLong("des") <= maintenant) choisie = etape;
        }
        return choisie;
    }

    // L'heure de la PROCHAINE étape (-1 s'il n'y en a plus).
    static long prochainChangement(Context contexte, long maintenant) {
        JSONObject p = programme(contexte);
        if (p == null) return -1;
        JSONArray etapes = p.optJSONArray("etapes");
        if (etapes == null) return -1;
        for (int i = 0; i < etapes.length(); i++) {
            long des = etapes.optJSONObject(i).optLong("des");
            if (des > maintenant) return des;
        }
        return -1;
    }

    // Le contenu à afficher MAINTENANT : l'étape actuelle du programme,
    // corrigée par les boutons appuyés depuis (file d'attente).
    // null = pas encore de programme (l'appli n'a jamais été ouverte).
    static Contenu contenuActuel(Context contexte, long maintenant) {
        JSONObject p = programme(contexte);
        if (p == null) return null;
        return calculer(p, actions(contexte), maintenant);
    }

    // Le calcul lui-même, sans Android (pour pouvoir le tester seul).
    static Contenu calculer(JSONObject p, JSONArray actions, long maintenant) {
        Contenu c = new Contenu();
        JSONArray etapes = p.optJSONArray("etapes");
        JSONObject etape = etapes == null ? null : etapeActuelle(etapes, maintenant);
        if (etape == null) return c;
        JSONObject titres = p.optJSONObject("titres");
        if (titres == null) titres = new JSONObject();

        // 1. Les boutons appuyés : tâches faites, tâche commencée
        String enCours = etape.isNull("enCours") ? null : etape.optString("enCours", null);
        String titreCommencee = null;
        for (int i = 0; i < actions.length(); i++) {
            JSONObject a = actions.optJSONObject(i);
            if (a == null) continue;
            String id = a.optString("id");
            if ("faire".equals(a.optString("action"))) c.faites.add(id);
            if ("commencer".equals(a.optString("action"))) {
                enCours = id;
                titreCommencee = a.isNull("titre") ? null : a.optString("titre", null);
            }
        }
        if (enCours != null && c.faites.contains(enCours)) enCours = null;

        // 2. Les tâches du moment encore à faire, dans l'ordre de priorité
        List<String> ordre = new ArrayList<>();
        List<String> cases = new ArrayList<>();
        JSONArray liste = etape.optJSONArray("ordre");
        for (int i = 0; liste != null && i < liste.length(); i++) {
            JSONArray paire = liste.optJSONArray(i);
            if (paire == null || c.faites.contains(paire.optString(0))) continue;
            ordre.add(paire.optString(0));
            cases.add(paire.optString(1));
        }
        c.nombre = ordre.size();

        // 3. La notification : la tâche en cours, sinon la première
        c.tacheId = enCours != null ? enCours : (ordre.isEmpty() ? null : ordre.get(0));
        c.commencee = enCours != null;
        if (c.tacheId != null) {
            // (une tâche commencée d'un autre moment n'est pas dans les titres :
            //  on prend alors le titre noté avec l'appui sur « Je commence »)
            if (!titres.has(c.tacheId)) c.titre = titreCommencee;
            else c.titre = titres.isNull(c.tacheId) ? null : titres.optString(c.tacheId, null);
        }

        // 4. La carte « 🎯 À faire » du widget : les premières, numérotées
        JSONObject casesInfos = p.optJSONObject("cases");
        int max = p.optInt("priorites", 4);
        for (int i = 0; i < Math.min(max, ordre.size()); i++) {
            try {
                JSONObject infos = casesInfos == null ? null : casesInfos.optJSONObject(cases.get(i));
                JSONObject element = new JSONObject();
                element.put("emoji", infos == null ? "" : infos.optString("emoji", ""));
                element.put("nom", infos == null ? "" : infos.optString("nom", ""));
                String id = ordre.get(i);
                element.put("titre", titres.isNull(id) ? JSONObject.NULL : titres.optString(id, ""));
                c.priorites.add(element);
            } catch (Exception e) {
                // élément illisible : on le saute
            }
        }
        return c;
    }
}
