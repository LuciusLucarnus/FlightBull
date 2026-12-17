package de.dartabend.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * FlightBull als eigenständige Android-App.
 * Die Oberfläche und die Kamera-Auswertung stecken in assets/web.
 * Für Fotos öffnet die App die Kamera des Handys und gibt das Bild an die Seite.
 * Für Backups öffnet sie die Dateiauswahl (JSON) und speichert Exporte in den Download-Ordner.
 * Für den Caller sagt die Android-Sprachausgabe Spieler und Stand an.
 */
public class MainActivity extends Activity {
    private static final int ANFORDERUNG_FOTO = 4711;
    private static final int ANFORDERUNG_DATEI = 4712;
    private static final int ANFORDERUNG_MIKRO = 4713;
    private static final int ANFORDERUNG_KAMERA = 4714;
    private static final String STARTSEITE = "file:///android_asset/web/index.html?apk=1";
    private static final String APP_HINTERGRUND = "#17181C";

    private WebView webView;
    private ValueCallback<Uri[]> dateiCallback;
    private File fotoDatei;
    private Uri fotoUri;
    private TextToSpeech tts;
    private volatile boolean ttsBereit;
    private boolean mikroAnfrageLaeuft;
    private PermissionRequest kameraAnfrage;
    private boolean kameraAnfrageLaeuft;
    private boolean backLaeuft;
    private Object backCallback;
    /** Letzte echte WindowInsets in physikalischen Pixeln: links, oben, rechts, unten. */
    private int[] letzteSafeArea;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor(APP_HINTERGRUND));
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        // Systemschrift mit übernehmen (Barrierefreiheit), aber in einem ruhigen Rahmen halten.
        s.setTextZoom(textZoomWert());
        // Online-Modus: Die Seite kommt aus file:// und darf den eingetragenen HTTP-Server erreichen.
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        // Live-Kamera und stummes Video sollen im WebView ohne zusätzlichen Tipp starten.
        s.setMediaPlaybackRequiresUserGesture(false);

        // Android 15/16 (targetSdk 35+) zeichnet die App hinter Status- und Navigationsleiste.
        // Ab Android 11 (API 30) lesen wir die echten WindowInsets (Systemleisten, Aussparung,
        // Pflicht-Gestenbereich, Tastatur) und geben sie als CSS-Pixel an die Seite weiter
        // (--safe-top/right/bottom/left). setPadding auf dem WebView wirkt nicht zuverlässig
        // auf Web-Inhalte; die Seite hält Kopf, Inhalt und Tab-Leiste selbst frei.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            try {
                getWindow().setStatusBarColor(Color.parseColor(APP_HINTERGRUND));
                getWindow().setNavigationBarColor(Color.parseColor(APP_HINTERGRUND));
            } catch (Exception ignoriert) {
            }
            webView.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    Insets system = insets.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout()
                            | WindowInsets.Type.mandatorySystemGestures());
                    Insets ime = insets.getInsets(WindowInsets.Type.ime());
                    int bottom = Math.max(system.bottom, ime.bottom);
                    safeAreaSetzen(system.left, system.top, system.right, bottom);
                    return insets;
                }
            });
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri ziel = request == null ? null : request.getUrl();
                return ziel == null || !ziel.toString().startsWith("file:///android_asset/");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                // Werte nach dem Laden erneut setzen, falls die Seite vorher noch nicht bereit war.
                safeAreaAnwenden();
                super.onPageFinished(view, url);
            }
        });

        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                        String mimetype, long contentLength) {
                if (url == null) return;
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Link ließ sich nicht öffnen.", Toast.LENGTH_LONG).show();
                    }
                    return;
                }
                Toast.makeText(MainActivity.this,
                        "Bilder werden in der App über „Bild speichern“ gesichert.",
                        Toast.LENGTH_LONG).show();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (request == null) return;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Uri herkunft = request.getOrigin();
                            boolean eigeneSeite = herkunft != null
                                    && "file".equals(herkunft.getScheme())
                                    && herkunft.getPath() != null
                                    && herkunft.getPath().startsWith("/android_asset/web/");
                            String[] ressourcen = request.getResources();
                            boolean nurKamera = ressourcen != null && ressourcen.length > 0;
                            boolean nurMikrofon = ressourcen != null && ressourcen.length > 0;
                            if (nurKamera) {
                                for (String r : ressourcen) {
                                    if (!PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) {
                                        nurKamera = false;
                                        break;
                                    }
                                }
                            }
                            if (nurMikrofon) {
                                for (String r : ressourcen) {
                                    if (!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) {
                                        nurMikrofon = false;
                                        break;
                                    }
                                }
                            }
                            if (!eigeneSeite || (!nurKamera && !nurMikrofon)) {
                                request.deny();
                                return;
                            }
                            if (nurMikrofon) {
                                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                                        == PackageManager.PERMISSION_GRANTED) {
                                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                                } else {
                                    request.deny();
                                }
                                return;
                            }
                            // Live-Kamera: nur die eigene Seite und nur die Kamera.
                            if (checkSelfPermission(Manifest.permission.CAMERA)
                                    == PackageManager.PERMISSION_GRANTED) {
                                request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                                return;
                            }
                            if (kameraAnfrage != null && kameraAnfrage != request) {
                                try { kameraAnfrage.deny(); } catch (Exception ignoriert) {}
                            }
                            kameraAnfrage = request;
                            if (kameraAnfrageLaeuft) return;
                            kameraAnfrageLaeuft = true;
                            try {
                                requestPermissions(new String[]{Manifest.permission.CAMERA}, ANFORDERUNG_KAMERA);
                            } catch (Exception e) {
                                kameraAnfrageLaeuft = false;
                                kameraAnfrage = null;
                                try { request.deny(); } catch (Exception ignoriert) {}
                            }
                        } catch (Exception e) {
                            try { request.deny(); } catch (Exception ignoriert) {}
                        }
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request != null && request == kameraAnfrage) {
                    kameraAnfrage = null;
                }
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (callback == null) return false;
                if (dateiCallback != null) {
                    try { dateiCallback.onReceiveValue(null); } catch (Exception ignoriert) {}
                }
                dateiCallback = callback;
                // Kamera-Aufnahme (capture="image/*") bleibt die Kamera-App.
                // Alles andere (z. B. Backup-JSON) geht an die Dateiauswahl des Systems.
                if (params != null && params.isCaptureEnabled()) {
                    return kameraOeffnen();
                }
                return dateiOeffnen();
            }
        });

        tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status == TextToSpeech.SUCCESS && tts != null) {
                    try {
                        int sprache = tts.setLanguage(Locale.GERMAN);
                        if (sprache == TextToSpeech.LANG_MISSING_DATA
                                || sprache == TextToSpeech.LANG_NOT_SUPPORTED) {
                            tts.setLanguage(Locale.getDefault());
                        }
                        tts.setSpeechRate(1.05f);
                        ttsBereit = true;
                    } catch (Exception e) {
                        ttsBereit = false;
                    }
                } else {
                    ttsBereit = false;
                }
            }
        });
        webView.addJavascriptInterface(new TtsBruecke(), "FlightBullTts");
        // Alter Brückenname bleibt für gespeicherte Web-Daten erhalten.
        webView.addJavascriptInterface(new TtsBruecke(), "VolltrefferTts");
        webView.addJavascriptInterface(new AndroidBruecke(), "FlightBullAndroid");

        setContentView(webView);
        if (Build.VERSION.SDK_INT >= 30) webView.requestApplyInsets();
        backRegistrieren();
        if (savedInstanceState == null) {
            webView.loadUrl(STARTSEITE);
        } else {
            boolean wiederhergestellt = false;
            try {
                wiederhergestellt = webView.restoreState(savedInstanceState) != null;
            } catch (Exception e) {
                wiederhergestellt = false;
            }
            if (!wiederhergestellt) webView.loadUrl(STARTSEITE);
        }
    }

    /** Systemschriftgröße als WebView-Textzoom (Prozent), begrenzt auf 70–200 %. */
    private int textZoomWert() {
        try {
            Configuration c = getResources().getConfiguration();
            float skala = c == null ? 1f : c.fontScale;
            int wert = Math.round(skala * 100f);
            if (wert < 70) wert = 70;
            if (wert > 200) wert = 200;
            return wert;
        } catch (Exception e) {
            return 100;
        }
    }

    /** Speichert die aktuellen Insets (physikalische Pixel) und gibt sie an die Seite weiter. */
    private void safeAreaSetzen(int left, int top, int right, int bottom) {
        letzteSafeArea = new int[]{left, top, right, bottom};
        safeAreaAnwenden();
    }

    /** Ruft window.__dartSafeArea mit CSS-Pixeln auf; ohne Insets bleiben die Werte 0. */
    private void safeAreaAnwenden() {
        if (webView == null) return;
        int[] a = letzteSafeArea;
        int left = a == null ? 0 : a[0];
        int top = a == null ? 0 : a[1];
        int right = a == null ? 0 : a[2];
        int bottom = a == null ? 0 : a[3];
        float dichte = getResources().getDisplayMetrics().density;
        if (dichte <= 0f) dichte = 1f;
        final String js = "(function(){if(window.__dartSafeArea){window.__dartSafeArea("
                + cssPx(top, dichte) + "," + cssPx(right, dichte) + ","
                + cssPx(bottom, dichte) + "," + cssPx(left, dichte) + ");}})()";
        jsAusfuehren(js);
    }

    private void jsAusfuehren(final String js) {
        if (js == null || webView == null) return;
        webView.post(new Runnable() {
            @Override
            public void run() {
                if (webView == null) return;
                try {
                    webView.evaluateJavascript(js, null);
                } catch (Exception ignoriert) {
                }
            }
        });
    }

    private static String cssPx(int px, float dichte) {
        if (px <= 0) return "0";
        return String.format(Locale.US, "%.2f", px / dichte);
    }

    /** Sprachansage (Caller) für die Web-Oberfläche. */
    private class TtsBruecke {
        @JavascriptInterface
        public boolean istBereit() {
            return ttsBereit && tts != null;
        }

        @JavascriptInterface
        public boolean sprechen(final String text) {
            if (text == null || text.trim().isEmpty()) return false;
            if (!ttsBereit || tts == null) return false;
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (tts == null || !ttsBereit) return;
                        try {
                            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "volltreffer-caller");
                        } catch (Exception ignoriert) {
                        }
                    }
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void stoppen() {
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (tts != null) {
                            try { tts.stop(); } catch (Exception ignoriert) {}
                        }
                    }
                });
            } catch (Exception ignoriert) {
            }
        }
    }

    /**
     * Android-Schnittstelle für Backup-Downloads, Bilder, Teilen, Vibration und App-Ende.
     * Speichert Backups über MediaStore im öffentlichen Ordner Download/FlightBull
     * (ab Android 10 ohne Speicherrecht) und meldet den genauen Speicherort zurück.
     * Auf älteren Android-Versionen landet die Datei im App-Ordner von FlightBull.
     */
    private class AndroidBruecke {
        @JavascriptInterface
        public boolean vibrieren(int ms) {
            if (ms <= 0) return false;
            int dauer = Math.max(1, Math.min(200, ms));
            try {
                Vibrator v;
                if (Build.VERSION.SDK_INT >= 31) {
                    v = Vibrator31.holen(MainActivity.this);
                } else {
                    v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                }
                if (v == null || !v.hasVibrator()) return false;
                if (Build.VERSION.SDK_INT >= 26) {
                    v.vibrate(VibrationEffect.createOneShot(dauer, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    v.vibrate(dauer);
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void bildschirmWach(final boolean an) {
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            if (an) {
                                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                            } else {
                                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                            }
                        } catch (Exception ignoriert) {
                        }
                    }
                });
            } catch (Exception ignoriert) {
            }
        }

        @JavascriptInterface
        public void mikrofonAnfragen() {
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            if (mikroAnfrageLaeuft) return;
                            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                                    == PackageManager.PERMISSION_GRANTED) {
                                mikrofonErgebnis(true);
                                return;
                            }
                            mikroAnfrageLaeuft = true;
                            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, ANFORDERUNG_MIKRO);
                        } catch (Exception e) {
                            mikroAnfrageLaeuft = false;
                            mikrofonErgebnis(false);
                        }
                    }
                });
            } catch (Exception ignoriert) {
            }
        }

        @JavascriptInterface
        public String backupSpeichern(String dateiname, String inhalt) {
            String name = nameBereinigen(dateiname);
            String text = inhalt == null ? "" : inhalt;
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    try {
                        return mediaStoreSpeichern(name, text);
                    } catch (Exception e) {
                        // MediaStore nicht verfügbar oder Schreiben abgelehnt: App-Ordner als Rückfallebene.
                    }
                }
                return appOrdnerSpeichern(name, text);
            } catch (Exception e) {
                String fehler = e.getMessage() == null || e.getMessage().trim().isEmpty()
                        ? "Speichern fehlgeschlagen." : e.getMessage();
                return ergebnisJson(false, "", "", fehler);
            }
        }

        @JavascriptInterface
        public String bildSpeichern(String dateiname, String base64) {
            String name = nameBereinigenBild(dateiname);
            if (base64 == null || base64.trim().isEmpty()) {
                return ergebnisJson(false, "", "", "Bild ist leer.");
            }
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                if (bytes == null || bytes.length == 0) {
                    return ergebnisJson(false, "", "", "Bild ist leer.");
                }
                if (Build.VERSION.SDK_INT >= 29) {
                    try {
                        return mediaStoreBildSpeichern(name, bytes);
                    } catch (Exception e) {
                        // MediaStore nicht verfügbar oder Schreiben abgelehnt: App-Ordner als Rückfallebene.
                    }
                }
                return appOrdnerBildSpeichern(name, bytes);
            } catch (Exception e) {
                String fehler = e.getMessage() == null || e.getMessage().trim().isEmpty()
                        ? "Speichern fehlgeschlagen." : e.getMessage();
                return ergebnisJson(false, "", "", fehler);
            }
        }

        @JavascriptInterface
        public boolean teilenText(final String titel, final String text) {
            if (text == null || text.trim().isEmpty()) return false;
            final boolean[] ok = {false};
            final CountDownLatch latch = new CountDownLatch(1);
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType("text/plain");
                            String betreff = titel == null ? "" : titel;
                            send.putExtra(Intent.EXTRA_SUBJECT, betreff);
                            send.putExtra(Intent.EXTRA_TEXT, text);
                            String dialogTitel = betreff.trim().isEmpty() ? "Teilen" : betreff;
                            startActivity(Intent.createChooser(send, dialogTitel));
                            ok[0] = true;
                        } catch (Exception e) {
                            try {
                                Toast.makeText(MainActivity.this,
                                        "Teilen ist auf diesem Gerät nicht verfügbar.",
                                        Toast.LENGTH_LONG).show();
                            } catch (Exception ignoriert) {
                            }
                        } finally {
                            latch.countDown();
                        }
                    }
                });
            } catch (Exception e) {
                return false;
            }
            try {
                latch.await(1500, TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return ok[0];
        }

        @JavascriptInterface
        public boolean teilenBild(final String dateiname, final String base64) {
            if (base64 == null || base64.trim().isEmpty()) return false;
            final String name = nameBereinigenBild(dateiname);
            final Uri uri;
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                if (bytes == null || bytes.length == 0) return false;
                File ordner = BildProvider.ordner(MainActivity.this);
                if (!ordner.exists() && !ordner.mkdirs()) return false;
                File datei = new File(ordner, name);
                FileOutputStream aus = new FileOutputStream(datei);
                try {
                    aus.write(bytes);
                    aus.flush();
                } finally {
                    aus.close();
                }
                uri = Uri.parse("content://" + getPackageName() + ".bilder/" + name);
            } catch (Exception e) {
                return false;
            }
            final boolean[] ok = {false};
            final CountDownLatch latch = new CountDownLatch(1);
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType("image/png");
                            send.putExtra(Intent.EXTRA_STREAM, uri);
                            send.putExtra(Intent.EXTRA_SUBJECT, "FlightBull");
                            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            send.setClipData(ClipData.newUri(getContentResolver(), "Bild", uri));
                            Intent chooser = Intent.createChooser(send, "Bild teilen");
                            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(chooser);
                            ok[0] = true;
                        } catch (Exception e) {
                            try {
                                Toast.makeText(MainActivity.this,
                                        "Teilen ist auf diesem Gerät nicht verfügbar.",
                                        Toast.LENGTH_LONG).show();
                            } catch (Exception ignoriert) {
                            }
                        } finally {
                            latch.countDown();
                        }
                    }
                });
            } catch (Exception e) {
                return false;
            }
            try {
                latch.await(1500, TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return ok[0];
        }

        @JavascriptInterface
        public void appBeenden() {
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try { finish(); } catch (Exception ignoriert) {}
                    }
                });
            } catch (Exception ignoriert) {
            }
        }
    }

    /** API-31-Zugriff auf den VibratorManager bleibt in einer eigenen Klasse. */
    private static class Vibrator31 {
        static Vibrator holen(MainActivity activity) {
            try {
                VibratorManager manager = (VibratorManager) activity.getSystemService(
                        android.content.Context.VIBRATOR_MANAGER_SERVICE);
                return manager == null ? null : manager.getDefaultVibrator();
            } catch (Exception e) {
                return null;
            }
        }
    }

    /** API-33-Back-Callback bleibt in einer eigenen Klasse, damit ältere Android-Versionen laden. */
    private static class Back33 {
        static Object registrieren(final MainActivity activity) {
            try {
                final android.window.OnBackInvokedCallback callback = new android.window.OnBackInvokedCallback() {
                    @Override
                    public void onBackInvoked() {
                        activity.zurueckBehandeln();
                    }
                };
                activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                        android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback);
                return callback;
            } catch (Exception e) {
                return null;
            }
        }

        static void abmelden(MainActivity activity, Object callback) {
            try {
                if (callback instanceof android.window.OnBackInvokedCallback) {
                    activity.getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(
                            (android.window.OnBackInvokedCallback) callback);
                }
            } catch (Exception ignoriert) {
            }
        }
    }

    private void backRegistrieren() {
        if (Build.VERSION.SDK_INT >= 33) {
            try {
                backCallback = Back33.registrieren(this);
            } catch (Exception e) {
                backCallback = null;
            }
        }
    }

    private void mikrofonErgebnis(final boolean erlaubt) {
        mikroAnfrageLaeuft = false;
        if (webView != null) {
            try {
                webView.evaluateJavascript(
                        "window.__dartMikroErlaubnis && window.__dartMikroErlaubnis("
                                + (erlaubt ? "true" : "false") + ")",
                        null);
            } catch (Exception ignoriert) {
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == ANFORDERUNG_MIKRO) {
            boolean erlaubt = grantResults != null && grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            mikrofonErgebnis(erlaubt);
            return;
        }
        if (requestCode == ANFORDERUNG_KAMERA) {
            boolean erlaubt = grantResults != null && grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            kameraAnfrageLaeuft = false;
            PermissionRequest anfrage = kameraAnfrage;
            kameraAnfrage = null;
            if (anfrage != null) {
                try {
                    if (erlaubt) {
                        anfrage.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        anfrage.deny();
                    }
                } catch (Exception ignoriert) {
                }
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    private static String nameBereinigen(String dateiname) {
        String sauber = dateiname == null ? "" : dateiname.replaceAll("[^A-Za-z0-9._-]", "_");
        sauber = sauber.replaceAll("^\\.+", "");
        if (sauber.isEmpty()) sauber = "flightbull-backup.json";
        if (!sauber.toLowerCase(Locale.ROOT).endsWith(".json")) sauber = sauber + ".json";
        if (sauber.length() > 80) sauber = sauber.substring(0, 75) + ".json";
        return sauber;
    }

    private static String nameBereinigenBild(String dateiname) {
        String sauber = dateiname == null ? "" : dateiname.replaceAll("[^A-Za-z0-9._-]", "_");
        sauber = sauber.replaceAll("^\\.+", "");
        if (sauber.isEmpty()) sauber = "flightbull-bild.png";
        if (!sauber.toLowerCase(Locale.ROOT).endsWith(".png")) sauber = sauber + ".png";
        if (sauber.length() > 80) sauber = sauber.substring(0, 76) + ".png";
        return sauber;
    }

    private static String ergebnisJson(boolean ok, String pfad, String hinweis, String fehler) {
        try {
            JSONObject o = new JSONObject();
            o.put("ok", ok);
            if (ok) {
                o.put("pfad", pfad);
                o.put("hinweis", hinweis);
            } else {
                o.put("fehler", fehler == null ? "" : fehler);
            }
            return o.toString();
        } catch (Exception e) {
            return ok ? "{\"ok\":true}" : "{\"ok\":false,\"fehler\":\"Speichern fehlgeschlagen.\"}";
        }
    }

    private String mediaStoreSpeichern(String name, String text) throws Exception {
        ContentResolver aufloeser = getContentResolver();
        ContentValues werte = new ContentValues();
        werte.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        werte.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
        werte.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/FlightBull");
        werte.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri sammlung = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
        Uri ziel = aufloeser.insert(sammlung, werte);
        if (ziel == null) throw new IOException("Kein Speicherort verfügbar.");
        try {
            OutputStream aus = aufloeser.openOutputStream(ziel);
            if (aus == null) throw new IOException("Schreiben nicht möglich.");
            try {
                aus.write(text.getBytes(StandardCharsets.UTF_8));
                aus.flush();
            } finally {
                aus.close();
            }
            ContentValues fertig = new ContentValues();
            fertig.put(MediaStore.MediaColumns.IS_PENDING, 0);
            aufloeser.update(ziel, fertig, null, null);
        } catch (Exception e) {
            try { aufloeser.delete(ziel, null, null); } catch (Exception ignoriert) {}
            throw e;
        }
        String echterName = anzeigeName(aufloeser, ziel, name);
        String pfad = Environment.DIRECTORY_DOWNLOADS + "/FlightBull/" + echterName;
        String hinweis = "Datei liegt im Ordner Download/FlightBull – zu finden über die Dateien-App unter Downloads.";
        return ergebnisJson(true, pfad, hinweis, null);
    }

    private String mediaStoreBildSpeichern(String name, byte[] bytes) throws Exception {
        ContentResolver aufloeser = getContentResolver();
        ContentValues werte = new ContentValues();
        werte.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        werte.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
        werte.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/FlightBull");
        werte.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri sammlung = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        Uri ziel = aufloeser.insert(sammlung, werte);
        if (ziel == null) throw new IOException("Kein Speicherort verfügbar.");
        try {
            OutputStream aus = aufloeser.openOutputStream(ziel);
            if (aus == null) throw new IOException("Schreiben nicht möglich.");
            try {
                aus.write(bytes);
                aus.flush();
            } finally {
                aus.close();
            }
            ContentValues fertig = new ContentValues();
            fertig.put(MediaStore.MediaColumns.IS_PENDING, 0);
            aufloeser.update(ziel, fertig, null, null);
        } catch (Exception e) {
            try { aufloeser.delete(ziel, null, null); } catch (Exception ignoriert) {}
            throw e;
        }
        String echterName = anzeigeName(aufloeser, ziel, name);
        String pfad = Environment.DIRECTORY_PICTURES + "/FlightBull/" + echterName;
        String hinweis = "Bild liegt in der Galerie unter Pictures/FlightBull.";
        return ergebnisJson(true, pfad, hinweis, null);
    }

    private static String anzeigeName(ContentResolver aufloeser, Uri ziel, String ersatz) {
        Cursor c = null;
        try {
            c = aufloeser.query(ziel, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null);
            if (c != null && c.moveToFirst()) {
                String n = c.getString(0);
                if (n != null && !n.trim().isEmpty()) return n;
            }
        } catch (Exception ignoriert) {
        } finally {
            if (c != null) c.close();
        }
        return ersatz;
    }

    private String appOrdnerSpeichern(String name, String text) throws Exception {
        File ordner = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (ordner == null) ordner = new File(getFilesDir(), "backups");
        if (!ordner.exists() && !ordner.mkdirs()) throw new IOException("Ordner nicht anlegbar.");
        File datei = new File(ordner, name);
        FileOutputStream aus = new FileOutputStream(datei);
        try {
            aus.write(text.getBytes(StandardCharsets.UTF_8));
            aus.flush();
        } finally {
            aus.close();
        }
        String hinweis = "Datei liegt im App-Ordner von FlightBull (Android/data/"
                + getPackageName() + "/files/Download).";
        return ergebnisJson(true, datei.getAbsolutePath(), hinweis, null);
    }

    private String appOrdnerBildSpeichern(String name, byte[] bytes) throws Exception {
        File ordner = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        if (ordner == null) ordner = new File(getFilesDir(), "bilder");
        if (!ordner.exists() && !ordner.mkdirs()) throw new IOException("Ordner nicht anlegbar.");
        File datei = new File(ordner, name);
        FileOutputStream aus = new FileOutputStream(datei);
        try {
            aus.write(bytes);
            aus.flush();
        } finally {
            aus.close();
        }
        String hinweis = "Bild liegt im App-Ordner von FlightBull (Android/data/"
                + getPackageName() + "/files/Pictures).";
        return ergebnisJson(true, datei.getAbsolutePath(), hinweis, null);
    }

    private boolean kameraOeffnen() {
        try {
            fotoDatei = new File(BildProvider.ordner(this), "foto.jpg");
            if (fotoDatei.exists() && !fotoDatei.delete()) {
                // Wird gleich überschrieben; ein Fehler hier ist nicht schlimm.
            }
            fotoUri = Uri.parse("content://" + getPackageName() + ".bilder/" + fotoDatei.getName());
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, fotoUri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.setClipData(ClipData.newUri(getContentResolver(), "Foto", fotoUri));
            startActivityForResult(intent, ANFORDERUNG_FOTO);
            return true;
        } catch (Exception e) {
            Toast.makeText(this, "Die Kamera ließ sich nicht öffnen.", Toast.LENGTH_LONG).show();
            if (dateiCallback != null) {
                try { dateiCallback.onReceiveValue(null); } catch (Exception ignoriert) {}
                dateiCallback = null;
            }
            return false;
        }
    }

    /** Dateiauswahl des Systems für den Backup-Import (JSON). */
    private boolean dateiOeffnen() {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(intent, ANFORDERUNG_DATEI);
            return true;
        } catch (ActivityNotFoundException e) {
            try {
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(intent, ANFORDERUNG_DATEI);
                return true;
            } catch (Exception e2) {
                return dateiAuswahlFehler();
            }
        } catch (Exception e) {
            return dateiAuswahlFehler();
        }
    }

    private boolean dateiAuswahlFehler() {
        Toast.makeText(this, "Die Dateiauswahl ließ sich nicht öffnen.", Toast.LENGTH_LONG).show();
        if (dateiCallback != null) {
            try { dateiCallback.onReceiveValue(null); } catch (Exception ignoriert) {}
            dateiCallback = null;
        }
        return false;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == ANFORDERUNG_DATEI) {
            ValueCallback<Uri[]> callback = dateiCallback;
            dateiCallback = null;
            if (callback == null) return;
            Uri ergebnis = null;
            if (resultCode == RESULT_OK && data != null) {
                ergebnis = data.getData();
                if (ergebnis == null && data.getClipData() != null
                        && data.getClipData().getItemCount() > 0) {
                    ergebnis = data.getClipData().getItemAt(0).getUri();
                }
            }
            try {
                callback.onReceiveValue(ergebnis == null ? null : new Uri[]{ergebnis});
            } catch (Exception ignoriert) {
            }
            return;
        }
        if (requestCode != ANFORDERUNG_FOTO) {
            super.onActivityResult(requestCode, resultCode, data);
            return;
        }
        ValueCallback<Uri[]> callback = dateiCallback;
        dateiCallback = null;
        if (callback == null) return;

        Uri ergebnis = null;
        if (resultCode == RESULT_OK) {
            if (fotoDatei != null && fotoDatei.exists() && fotoDatei.length() > 0) {
                ergebnis = fotoUri != null ? fotoUri
                        : Uri.parse("content://" + getPackageName() + ".bilder/" + fotoDatei.getName());
            } else if (data != null && data.getData() != null) {
                ergebnis = data.getData();
            } else if (data != null && data.getExtras() != null
                    && data.getExtras().get("data") instanceof Bitmap) {
                // Manchen Kamera-Apps liefern nur ein Vorschaubild.
                Bitmap bild = (Bitmap) data.getExtras().get("data");
                try {
                    File datei = new File(BildProvider.ordner(this), "vorschau.jpg");
                    FileOutputStream out = new FileOutputStream(datei);
                    try {
                        bild.compress(Bitmap.CompressFormat.JPEG, 92, out);
                        out.flush();
                    } finally {
                        out.close();
                    }
                    ergebnis = Uri.parse("content://" + getPackageName() + ".bilder/" + datei.getName());
                } catch (Exception e) {
                    ergebnis = null;
                }
            }
        }
        try {
            callback.onReceiveValue(ergebnis == null ? null : new Uri[]{ergebnis});
        } catch (Exception ignoriert) {
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            if (Build.VERSION.SDK_INT >= 30) webView.requestApplyInsets();
            jsAusfuehren("window.__dartWakeLockAktualisieren && window.__dartWakeLockAktualisieren()");
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // Drehung oder Größenänderung: Textzoom und Insets neu setzen (z. B. Aussparung in Querlage).
        if (webView != null) {
            try {
                webView.getSettings().setTextZoom(textZoomWert());
            } catch (Exception ignoriert) {
            }
            if (Build.VERSION.SDK_INT >= 30) webView.requestApplyInsets();
            safeAreaAnwenden();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        jsAusfuehren("window.__dartSofortSpeichern && window.__dartSofortSpeichern()");
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            try {
                webView.saveState(outState);
            } catch (Exception ignoriert) {
            }
        }
    }

    @Override
    public void onBackPressed() {
        zurueckBehandeln();
    }

    /** Zurück: offenen Datei-Dialog abbrechen, sonst entscheidet die Web-Oberfläche. */
    private void zurueckBehandeln() {
        if (backLaeuft) return;
        if (dateiCallback != null) {
            try { dateiCallback.onReceiveValue(null); } catch (Exception ignoriert) {}
            dateiCallback = null;
            return;
        }
        if (webView == null) {
            beenden();
            return;
        }
        backLaeuft = true;
        try {
            webView.evaluateJavascript(
                    "(function(){try{return !!(window.__flightbullBack && window.__flightbullBack());}catch(e){return false;}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            backLaeuft = false;
                            if (!"true".equals(value)) beenden();
                        }
                    });
        } catch (Exception e) {
            backLaeuft = false;
            beenden();
        }
    }

    private void beenden() {
        try {
            finish();
        } catch (Exception e) {
            try { MainActivity.super.onBackPressed(); } catch (Exception ignoriert) {}
        }
    }

    @Override
    protected void onDestroy() {
        backLaeuft = false;
        if (backCallback != null && Build.VERSION.SDK_INT >= 33) {
            Back33.abmelden(this, backCallback);
            backCallback = null;
        }
        mikroAnfrageLaeuft = false;
        kameraAnfrageLaeuft = false;
        if (kameraAnfrage != null) {
            try { kameraAnfrage.deny(); } catch (Exception ignoriert) {}
            kameraAnfrage = null;
        }
        if (dateiCallback != null) {
            try { dateiCallback.onReceiveValue(null); } catch (Exception ignoriert) {}
            dateiCallback = null;
        }
        ttsBereit = false;
        if (tts != null) {
            try { tts.stop(); } catch (Exception ignoriert) {}
            try { tts.shutdown(); } catch (Exception ignoriert) {}
            tts = null;
        }
        if (webView != null) {
            try { webView.destroy(); } catch (Exception ignoriert) {}
            webView = null;
        }
        super.onDestroy();
    }
}
