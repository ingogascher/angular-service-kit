# Changelog

## 0.2.0 — 2026-12-27

Anmeldung über die Wege des Gateways aus `go-service-kit` (ab 0.14.0):

- `angular-service-kit/session`: `SessionStore` — wer angemeldet ist; prüft beim Öffnen und beim Zurückkehren, folgt auch Änderungen in einem anderen Fenster. Dazu Schutz der Seiten
  (`signedInGuard`, `loginGuard`, `newPasswordGuard`), `sessionInterceptor` und Rückkehr auf die gewollte Seite nach neuer Anmeldung.
- `angular-service-kit/organisms`: `LoginForm`, `NewPasswordForm`, `UserMenu`, `SignOutButton`, `NavigationBar`.
- `angular-service-kit/molecules`: `RetryMessage`, `PasswordField`, `BusyButton`, `Notice`.
- `angular-service-kit/templates`: `StandalonePage` — Seite ohne Kopfzeile; `AppShell` hat den Platz `kitAppNavigation`.
- `angular-service-kit/testing`: `setDevice` und `shownAppearance` für Tests im Browser.
- Befehl `angular-service-kit budget`: Größe des anfänglichen JavaScripts.
- Neue Peer-Pakete: `@angular/forms`, `@angular/router`, `rxjs`; für `testing` zusätzlich `vitest`.

## 0.1.1 — 2026-12-27

- Tastaturfokus: Jede Komponente von Material zeigt ihren deutlichen Rahmen.
- `AppearanceSwitcher`: Die Auswahl hebt sich klar von der Kopfzeile ab, und er bleibt auch bei großer Schrift in der Kopfzeile.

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
