package io.github.madixsanzeu.tda;

// =====================================================================
// MainActivity — l'écran principal de l'appli Android.
// Capacitor la crée toute seule ; on la remplace par cette version
// (voir .github/workflows/android.yml) uniquement pour DÉCLARER nos
// deux outils "maison" écrits en Java, afin que le JavaScript puisse
// les appeler (voir js/natif.js) :
//   - WidgetPlugin : met à jour le widget d'écran d'accueil ;
//   - VerrouPlugin : demande l'empreinte ou le visage.
// =====================================================================

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Les outils doivent être déclarés AVANT super.onCreate.
        registerPlugin(WidgetPlugin.class);
        registerPlugin(VerrouPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
