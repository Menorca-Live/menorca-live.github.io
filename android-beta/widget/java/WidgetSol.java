package __PKG__;

// Widget «Sol en Menorca» (solo en el APK): próximo atardecer y próximo amanecer, con la nota del cielo y el mejor mirador.
// Los datos vienen de https://menorca-live.github.io/widget.json (lo genera el bot del tiempo con el mismo cálculo que la app).
// Se guardan en el móvil: si no hay conexión, sigue mostrando los siguientes con lo último descargado.
// El flujo del APK copia este archivo al proyecto de Bubblewrap y cambia __PKG__ y __INICIO__.

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class WidgetSol extends AppWidgetProvider {
    static final String DATOS = "https://menorca-live.github.io/widget.json";
    static final String INICIO = "__INICIO__";
    static final String PREFS = "widget_sol";

    // [es, en, ca, de, it, fr], como en la app
    static final String[] IDIOMAS = {"es", "en", "ca", "de", "it", "fr"};
    static final String[][] TXT = {
        {"Atardecer", "Sunset", "Posta de sol", "Sonnenuntergang", "Tramonto", "Coucher du soleil"},
        {"Amanecer", "Sunrise", "Sortida del sol", "Sonnenaufgang", "Alba", "Lever du soleil"},
        {"hoy", "today", "avui", "heute", "oggi", "aujourd'hui"},
        {"mañana", "tomorrow", "demà", "morgen", "domani", "demain"},
        {"Sin previsión todavía", "No forecast yet", "Sense previsió encara", "Noch keine Vorhersage", "Nessuna previsione ancora", "Pas encore de prévision"},
        {"Cargando…", "Loading…", "Carregant…", "Wird geladen…", "Caricamento…", "Chargement…"},
    };

    @Override
    public void onUpdate(final Context c, final AppWidgetManager m, final int[] ids) {
        pintar(c, m, ids);   // primero con lo guardado, al momento
        final PendingResult pr = goAsync();
        new Thread(new Runnable() {
            public void run() {
                try { if (descargar(c)) pintar(c, m, ids); } catch (Throwable e) { /* sin conexión: se queda lo guardado */ }
                finally { pr.finish(); }
            }
        }).start();
    }

    static boolean descargar(Context c) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(DATOS).openConnection();
        h.setConnectTimeout(8000);
        h.setReadTimeout(8000);
        h.setUseCaches(false);
        try {
            if (h.getResponseCode() != 200) return false;
            InputStream in = h.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            String s = out.toString("UTF-8");
            if (new JSONObject(s).getJSONArray("eventos").length() == 0) return false;   // nunca se guarda una respuesta vacía o de error
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("json", s).apply();
            return true;
        } finally {
            h.disconnect();
        }
    }

    static int idioma() {
        String l = Locale.getDefault().getLanguage();
        for (int i = 0; i < IDIOMAS.length; i++) if (IDIOMAS[i].equals(l)) return i;
        return 1;   // inglés si el móvil está en otro idioma
    }

    static void pintar(Context c, AppWidgetManager m, int[] ids) {
        int L = idioma();
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_sol);
        JSONObject am = null, at = null;
        boolean hayDatos = false;
        try {
            String s = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("json", null);
            if (s != null) {
                hayDatos = true;
                JSONArray ev = new JSONObject(s).getJSONArray("eventos");
                long ahora = System.currentTimeMillis();
                for (int i = 0; i < ev.length(); i++) {
                    JSONObject e = ev.getJSONObject(i);
                    if (e.getLong("t") < ahora) continue;
                    if ("amanecer".equals(e.getString("tipo"))) { if (am == null) am = e; }
                    else if (at == null) at = e;
                }
            }
        } catch (Exception e) { /* datos dañados: se muestra «Cargando…» y se vuelven a pedir */ }
        fila(v, R.id.w_at_t, R.id.w_at_s, at, TXT[0][L], L, hayDatos);
        fila(v, R.id.w_am_t, R.id.w_am_s, am, TXT[1][L], L, hayDatos);

        // Al tocarlo se abre la app en la pestaña Sol
        Intent i = new Intent(c, LauncherActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.setData(Uri.parse(INICIO + "?vista=sol"));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_raiz, pi);
        m.updateAppWidget(ids, v);
    }

    static void fila(RemoteViews v, int idT, int idS, JSONObject e, String nombre, int L, boolean hayDatos) {
        if (e == null) {
            v.setTextViewText(idT, nombre);
            v.setTextViewText(idS, TXT[hayDatos ? 4 : 5][L]);
            return;
        }
        try {
            v.setTextViewText(idT, nombre + " " + dia(e.getLong("t"), L) + " · " + e.getString("hora"));
            v.setTextViewText(idS, e.isNull("nota") ? TXT[4][L] : e.getInt("nota") + "/100 · " + e.getString("sitio"));
        } catch (Exception x) {
            v.setTextViewText(idT, nombre);
            v.setTextViewText(idS, TXT[4][L]);
        }
    }

    static String dia(long t, int L) {
        Calendar a = Calendar.getInstance(), b = Calendar.getInstance();
        b.setTimeInMillis(t);
        if (a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)) return TXT[2][L];
        a.add(Calendar.DAY_OF_YEAR, 1);
        if (a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)) return TXT[3][L];
        return new SimpleDateFormat("EEE", new Locale(IDIOMAS[L])).format(new Date(t));
    }
}
