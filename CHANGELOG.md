# Changelog

## 0.1.0 — 2026-12-26

Erste Ausgabe:

- `angular-service-kit/theme`: `AppearanceStore` — helle, dunkle oder die Darstellung des Geräts, je Gerät gespeichert.
- `browser/appearance.js`: zeigt die gespeicherte Darstellung schon vor dem Start von Angular.
- `angular-service-kit/molecules`: `AppearanceSwitcher` — Umschalter für die Darstellung.
- `angular-service-kit/templates`: `AppShell` — App-Rahmen mit Kopfzeile.
- `angular-service-kit/styles.css`: Grundlage jeder Seite, Roboto aus dem Paket.
- Befehl `angular-service-kit`: `theme` (Farbschema aus der Konfiguration, mit Prüfung für das Gate), `audit`, `outdated`.
- Einstellungen des Gates: TypeScript und Angular-Compiler, ESLint, stylelint, Prettier, Grenzen (dependency-cruiser), jscpd.
- Katalog mit Storybook, geprüft auf fehlende Einträge und auf Barrierefreiheit in hell und dunkel.
