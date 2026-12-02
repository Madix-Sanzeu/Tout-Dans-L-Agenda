package io.github.madixsanzeu.tda;

// =====================================================================
// MainActivity — l'écran principal de l'appli Android.
// Capacitor la crée toute seule ; on la remplace par cette version
// (voir .github/workflows/android.yml) uniquement pour DÉCLARER nos
// nos outils "maison" écrits en Java, afin que le JavaScript puisse
// les appeler (voir js/natif.js) :
//   - WidgetPlugin : met à jour le widget d'écran d'accueil ;
//   - VerrouPlugin : demande l'empreinte ;
//   - ReglagesPlugin : ouvre les réglages de notifications de l'appli ;
//   - TacheDuMomentPlugin : la notification « tâche du moment » vivante,
//     appli fermée (voir TacheDuMomentTDA et ProgrammeTDA).
// =====================================================================

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Les outils doivent être déclarés AVANT super.onCreate.
        registerPlugin(WidgetPlugin.class);
        registerPlugin(VerrouPlugin.class);
        registerPlugin(ReglagesPlugin.class);
        registerPlugin(TacheDuMomentPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
