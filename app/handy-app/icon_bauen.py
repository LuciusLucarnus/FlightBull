"""Erzeugt die FlightBull-App-Icons (4.5) aus den gelieferten Brand-Dateien.

Die Quellen sind unveränderte Rasterisierungen der mitgelieferten SVGs:
- brand/flightbull-app-icon-1024.png           (aus flightbull-app-icon.svg, 1024 x 1024)
- brand/flightbull-android-foreground-1024.png (aus flightbull-android-foreground.svg, transparent)

Erzeugt:
- Legacy-Icon-Kacheln (ic_launcher.png, ic_launcher_round.png) aus dem kompletten App-Icon
- Adaptive-Icon-Vordergrund (ic_launcher_foreground.png) aus dem Android-Foreground
- Adaptive-Icon-Hintergrund (ic_launcher_background.png) in #17181C (Farbe aus dem App-Icon)
- Monochrome Silhouette (ic_launcher_monochrome.png) aus der Alpha-Maske des Vordergrunds
- Adaptive Icon-XMLs (ic_launcher.xml, ic_launcher_round.xml) für API 26+
- icon.ico aus dem App-Icon
"""
from pathlib import Path

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
BRAND = HIER / "brand"
GROESSEN = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ADAPTIV = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
HINTERGRUND = (23, 24, 28, 255)  # #17181C aus flightbull-app-icon.svg


def lade(name: str) -> Image.Image:
    pfad = BRAND / name
    if not pfad.is_file():
        raise SystemExit("Fehlt: %s" % pfad)
    return Image.open(pfad).convert("RGBA")


def main() -> None:
    app_icon = lade("flightbull-app-icon-1024.png")
    vordergrund = lade("flightbull-android-foreground-1024.png")

    for dichte, groesse in GROESSEN.items():
        ziel = HIER / "res" / ("mipmap-" + dichte)
        ziel.mkdir(parents=True, exist_ok=True)
        icon = app_icon.resize((groesse, groesse), Image.LANCZOS)
        icon.save(ziel / "ic_launcher.png")
        rund = icon.copy()
        maske = Image.new("L", (groesse, groesse), 0)
        ImageDraw.Draw(maske).ellipse((0, 0, groesse - 1, groesse - 1), fill=255)
        rund.putalpha(maske)
        rund.save(ziel / "ic_launcher_round.png")
        print("ok", ziel / "ic_launcher.png", "+ ic_launcher_round.png")

    for dichte, groesse in ADAPTIV.items():
        ziel = HIER / "res" / ("mipmap-" + dichte)
        ziel.mkdir(parents=True, exist_ok=True)
        vg = vordergrund.resize((groesse, groesse), Image.LANCZOS)
        vg.save(ziel / "ic_launcher_foreground.png")
        bg = Image.new("RGBA", (groesse, groesse), HINTERGRUND)
        bg.save(ziel / "ic_launcher_background.png")
        # Monochrome Variante für Themed Icons (Android 13+): Weiß mit der Alpha-Maske des Logos.
        mono = Image.new("RGBA", (groesse, groesse), (255, 255, 255, 0))
        mono.putalpha(vg.getchannel("A"))
        mono.save(ziel / "ic_launcher_monochrome.png")
        print("ok", ziel / "ic_launcher_foreground.png", "+ ic_launcher_background.png", "+ ic_launcher_monochrome.png")

    anydpi = HIER / "res" / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    adaptiv = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@mipmap/ic_launcher_background" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
        '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />\n'
        '</adaptive-icon>\n'
    )
    (anydpi / "ic_launcher.xml").write_text(adaptiv, encoding="utf-8")
    (anydpi / "ic_launcher_round.xml").write_text(adaptiv, encoding="utf-8")
    print("ok", anydpi / "ic_launcher.xml", "+ ic_launcher_round.xml")

    ico = HIER.parent / "icon.ico"
    gross = app_icon.resize((256, 256), Image.LANCZOS)
    gross.save(ico, format="ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print("ok", ico)


if __name__ == "__main__":
    main()
