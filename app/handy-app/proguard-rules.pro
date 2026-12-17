# R8/ProGuard-Regeln für FlightBull.
# Manifest-Komponenten behalten ihre Klassennamen, weil AndroidManifest.xml sie so nennt.
-keep class de.dartabend.app.MainActivity { *; }
-keep class de.dartabend.app.BildProvider { *; }

# Von JavaScript aufgerufene Brückenmethoden werden über Reflexion gefunden.
# Namen und Annotation müssen erhalten bleiben.
-keepattributes JavascriptInterface,*Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Schattenklassen mit gewöhnlichen Namen bleiben lesbar (Build-Ausgabe-Härtung).
-keep class de.dartabend.app.SessionStore { *; }
-keep class de.dartabend.app.LedgerSync { *; }
-keep class de.dartabend.app.QuotaPolicy { *; }

# Übrige App-Klassen (z. B. innere Klassen, R) umbenennen und in ein kurzes Paket legen.
-repackageclasses 'x'
-allowaccessmodification

# Debug-Infos (Zeilen, lokale Namen) und Quelldateinamen entfernt javac -g:none bereits
# vor R8 (siehe bauen.sh, HAERTUNG=1). R8 setzt den SourceFile-Eintrag nur auf den
# generischen Wert "SourceFile".
-dontwarn android.webkit.**
