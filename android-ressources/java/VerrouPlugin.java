package io.github.madixsanzeu.tda;

// =====================================================================
// VerrouPlugin — demander l'empreinte (verrouillage).
// js/natif.js appelle :
//   VerrouTDA.disponible()   → { disponible: true/false }
//   VerrouTDA.authentifier({ titre, boutonCode })
//       → { ok: true } si c'est bien la personne,
//         { ok: false, code, message } si elle annule ou touche le bouton
//         « Utiliser mon code » (l'appli montre alors son propre code).
//
// Volontairement, on N'ACCEPTE PAS le code du téléphone : l'appli a son
// propre code (js/verrou.js), pour qu'une personne qui connaît le code
// du téléphone ne puisse pas ouvrir l'appli.
// Outil Android utilisé : BiometricPrompt (bibliothèque androidx.biometric,
// ajoutée par .github/workflows/android.yml).
// =====================================================================

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "VerrouTDA")
public class VerrouPlugin extends Plugin {

    // "WEAK" : toute biométrie acceptée par Android pour les applis (en pratique
    // l'empreinte ; le visage des Xiaomi et de la plupart des Android n'y est pas).
    private static final int AUTORISES = BiometricManager.Authenticators.BIOMETRIC_WEAK;

    @PluginMethod
    public void disponible(PluginCall appel) {
        int etat = BiometricManager.from(getContext()).canAuthenticate(AUTORISES);
        JSObject reponse = new JSObject();
        reponse.put("disponible", etat == BiometricManager.BIOMETRIC_SUCCESS);
        reponse.put("code", etat);
        appel.resolve(reponse);
    }

    @PluginMethod
    public void authentifier(final PluginCall appel) {
        final String titre = appel.getString("titre", "Ouvrir l'appli");
        final String boutonCode = appel.getString("boutonCode", "Utiliser mon code");

        // La fenêtre d'empreinte doit être créée sur le "fil principal" d'Android.
        getActivity().runOnUiThread(() -> {
            BiometricPrompt.PromptInfo infos = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(titre)
                    .setNegativeButtonText(boutonCode)
                    .setAllowedAuthenticators(AUTORISES)
                    .build();

            BiometricPrompt fenetre = new BiometricPrompt(getActivity(),
                    ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult resultat) {
                            JSObject reponse = new JSObject();
                            reponse.put("ok", true);
                            appel.resolve(reponse);
                        }

                        @Override
                        public void onAuthenticationError(int code, @NonNull CharSequence message) {
                            // Annulé, bouton « Utiliser mon code », trop d'essais…
                            JSObject reponse = new JSObject();
                            reponse.put("ok", false);
                            reponse.put("code", code);
                            reponse.put("message", message.toString());
                            appel.resolve(reponse);
                        }
                        // onAuthenticationFailed (doigt non reconnu) : la fenêtre reste
                        // ouverte et Android propose de réessayer : rien à faire.
                    });
            fenetre.authenticate(infos);
        });
    }
}
