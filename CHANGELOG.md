# Changelog

## 0.11.2 — 2027-01-02

- Roboto kommt aus `@fontsource/roboto` 6.0.0. Für Apps mit eigener Schrift ändert sich nichts.

## 0.11.1 — 2026-12-30

- `offline-worker.js` fasst nur GET an, Formulare gehen unberührt zum Server.
- `offline-worker.js`: Blieb eine Anfrage ohne Antwort, führt „Erneut versuchen“ wieder sofort zur App. Bisher hielt die alte Anfrage die neue
  bis zu 20 Sekunden auf.
- `InstallPrompt`: Die Symbole der Anleitung für das iPhone stehen auf der Höhe ihrer Zeile.
- Dialoge, die höher sind als der Bildschirm, scrollen in sich, etwa bei sehr großer Schrift. Bisher war der Knopf nicht erreichbar.
- Seite ohne Netz: Fortschritt beim erneuten Versuch, größere Trefferfläche, Farbe des Geräterahmens. Ihr Inhalt liegt jetzt in `<main>`.

## 0.11.0 — 2026-12-30

- `angular-service-kit/organisms/install-prompt`: `InstallPrompt` — Dialog, wie die App auf den Home-Bildschirm kommt: die Schritte auf dem iPhone in Safari,
  ein Knopf „Installieren“ auf Android in Chrome. Dazu `provideInstallOffer` aus `angular-service-kit/install`.
- `angular-service-kit/update`: `NewVersion` — fragt alle 15 Minuten, ob der Server eine neuere Fassung der App hat, und lädt sie, wenn die App es will.
- `angular-service-kit/offline`: `registerOfflinePage` — eigene Seite, wenn der Server beim Öffnen nicht erreichbar ist, mit `browser/offline-worker.js`,
  `browser/offline.js` und `browser/offline.css`.
- `AppearanceStore`: Hat die Seite ein `<meta name="theme-color">`, folgt es der Darstellung; danach richtet Android Uhrzeit und Akku.
- `openDialog`: `closed` meldet, dass jemand den Dialog geschlossen hat. `openDialogNext` wartet, bis ein offener Dialog zu ist.

## 0.10.3 — 2026-12-29

- Die Links von `NavigationBar` und `LinkList` erscheinen auch in den Tests einer App (`ng test`). Mit 0.10.2 blieben sie dort leer; gebaute
  Apps waren nicht betroffen.

## 0.10.2 — 2026-12-29

- `NavigationBar` und `LinkList` laden ihre Links gleich nach dem Start der App nach. Die Listen von Angular Material und `@angular/forms` liegen damit
  nicht mehr im anfänglichen JavaScript. Ein Test, der die Links liest, wartet auf sie.
  Scheitert das Nachladen, stehen dort einfache Links, die die Seite neu laden.

## 0.10.1 — 2026-12-29

- `AccountManager`: Ein Doppelklick auf „Zurücksetzen“ setzt nur noch ein Startpasswort, und genau das wird angezeigt.
- `AccountManager`: Solange eine Änderung läuft, sind die Menüs gesperrt; danach lesen Bildschirmleser den neuen Stand der Zeile.
- Dialoge: Nach dem Löschen bleibt der Fokus im Bild, die Knöpfe haben Abstand, lange Wörter werden getrennt.

## 0.10.0 — 2026-12-29

**Bruch:** Der Umschalter für die Darstellung hat einen eigenen Einstiegspunkt, damit eine App ihn nach dem Start laden kann, etwa mit `@defer`:

| bisher                                                                       | jetzt                                               |
| ---------------------------------------------------------------------------- | --------------------------------------------------- |
| `AppearanceSwitcher`, `AppearanceLabels` aus `angular-service-kit/molecules` | `angular-service-kit/molecules/appearance-switcher` |

## 0.9.0 — 2026-12-29

- `angular-service-kit/organisms/account-manager`: `AccountManager` — Konten auflisten, anlegen, ändern, sperren und löschen, mit Startpasswort zum
  Weitergeben.
- `angular-service-kit/organisms/password-dialog`: `PasswordDialog` — das eigene Passwort von jeder Seite aus ändern.
- `angular-service-kit/dialog`: `openDialog` — „Zurück“ schließt nur den Dialog. `AppShell` räumt beim Start auf, was davon im Verlauf übrig ist.
- `SessionStore.changePassword` führt nur noch nach einem Startpasswort zur Startseite, sonst bleibt die Seite.
- `NewPasswordForm`: Ausgang `changed` und Platz neben dem Knopf; `BusyButton`: `disabled`; `UserMenu`: `close()`.

## 0.8.0 — 2026-12-29

**Bruch:** Die Navigation steht links neben der Seite statt unter der Kopfzeile; schmaler als 840 px öffnet sie ein Menüknopf in der Kopfzeile. Umstieg:

| was                        | zu tun                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `NavigationItem`           | jeder Punkt braucht `icon`, das `d` eines SVG-Pfads in einem Feld von 24 mal 24                               |
| `NavigationLabels`         | braucht `menu`, den Namen des Menüknopfs                                                                      |
| Platz `kitAppNavigation`   | nimmt nur noch eine `NavigationBar`, keine eigene Navigation der App                                          |
| `AppShell`                 | braucht `provideRouter`; die Kopfzeile bleibt beim Scrollen stehen, eigene klebende Leisten beginnen darunter |
| Tests, die Punkte aufrufen | Fenster mindestens 840 px breit oder vorher den Menüknopf drücken                                             |

- `NavigationBar`: Punkte mit Symbol; die nur für eine Rolle stehen unten, abgetrennt. `alsoAt` nennt weitere Adressen, die zu einem Punkt gehören.
  Passen mehrere, ist der mit der längsten passenden Adresse hervorgehoben.
- `AppShell`: `home` macht Icon und Name zum Link. Kopfzeile und Navigation bleiben beim Scrollen stehen.
- `angular-service-kit/templates`: `LinkPage` — Seite mit Überschrift und Links; dazu `LinkList` in `angular-service-kit/organisms`.
- `angular-service-kit/base.css` und `styles.css`: Was den Fokus bekommt oder angesprungen wird, liegt nicht unter der Kopfzeile.

## 0.7.2 — 2026-12-28

- `Carousel`: Lud eine Seite nach, während er noch zur nächsten glitt, sprang er manchmal auf die vorige zurück.

## 0.7.1 — 2026-12-28

- `SnapList`: Fällt der gezeigte Eintrag weg, etwa eine Meldung, ist der zu sehen, der an seine Stelle tritt. Bisher stand die Liste danach manchmal
  hinter den neuen Einträgen.
- `Carousel`: Ein Druck auf Knopf oder Taste genau am Ende der vorigen Bewegung ging manchmal verloren.

## 0.7.0 — 2026-12-28

- `angular-service-kit/organisms/carousel`: `Carousel` und `CarouselPage` — Seiten nebeneinander, etwa Bilder, mit Wischen, zwei Knöpfen und den Pfeiltasten
  links und rechts. „Bewegung reduzieren“ am Gerät wird beachtet.
- `angular-service-kit/base.css` und `styles.css`: Ansagen des `LiveAnnouncer` stehen nicht mehr sichtbar am Ende der Seite, solange noch kein Menü
  oder Dialog offen war.

## 0.6.0 — 2026-12-27

- Farbschema: `background` darf für hell und dunkel verschieden sein, `{ "light": …, "dark": … }`.
- Farbschema: `font` nennt eine eigene Schrift samt Stärke der Überschriften; dazu `angular-service-kit/base.css`, die Grundlage ohne Roboto.
- `RetryMessage`: Eingabe `tone`; mit `hint` ist die Meldung ein neutraler Hinweis.
- `SnapList`: Fällt der Eintrag mit dem Fokus weg, geht der Fokus auf den über, der an seine Stelle tritt. Bisher begann die Tastatur wieder oben auf der Seite.

## 0.5.2 — 2026-12-27

- `SnapList`: Der Fokus geht mit zum gezeigten Eintrag. Bisher blieb er auf dem alten, und die Eingabetaste wirkte dort, wo sie niemand sieht.

## 0.5.1 — 2026-12-27

- `SnapList`: Wird das Gerät mitten im Wisch gedreht oder ändert sich die Höhe, bleibt der gezeigte Eintrag. Bisher landete die Liste viele Einträge weiter.

## 0.5.0 — 2026-12-27

- `SnapList`: `moving` meldet, ob die Liste unterwegs ist oder ein Finger auf ihr liegt. Einträge erst einfügen oder wegnehmen, wenn es `false` meldet: Während der
  Bewegung kann der Browser sonst auf einen früheren Eintrag zurückspringen.

## 0.4.0 — 2026-12-27

- `angular-service-kit/organisms/snap-list`: `SnapList` und `SnapItem` — Einträge, die je die Seite unter der Kopfzeile füllen und einrasten, mit
  Wischen, Mausrad und Pfeiltasten. Ein Eintrag darf höher sein; „Bewegung reduzieren“ am Gerät wird beachtet.
- `AppShell`: Die Seite ist Bezugsrahmen für Inhalte, die sie ganz füllen (`position: relative`).

## 0.3.1 — 2026-12-27

- `SessionStore`: Lässt sich die Seite, zu der An- oder Abmelden führt, nach einem Update der App nicht mehr nachladen, lädt sich die App
  dort neu. Bisher blieb die alte Seite stehen.

## 0.3.0 — 2026-12-27

**Bruch:** Die Formulare und das Passwortfeld haben eigene Einstiegspunkte, damit eine App sie erst mit ihrer Seite lädt:

| bisher                                                                     | jetzt                                             |
| -------------------------------------------------------------------------- | ------------------------------------------------- |
| `LoginForm`, `LoginLabels` aus `angular-service-kit/organisms`             | `angular-service-kit/organisms/login-form`        |
| `NewPasswordForm`, `NewPasswordLabels` aus `…/organisms`                   | `angular-service-kit/organisms/new-password-form` |
| `PasswordField`, `PasswordFieldLabels` aus `angular-service-kit/molecules` | `angular-service-kit/molecules/password-field`    |
| `FailureLabels` aus `angular-service-kit/organisms`                        | entfällt, enthalten in den Labels der Formulare   |

- `PasswordField` hat die Eingabe `hint`, `NewPasswordLabels` das Feld `newPasswordHint` (beide optional): Hinweis unter dem Feld, etwa zur
  Passwortregel.
- `LoginForm`: Leerzeichen vor und hinter dem Namen zählen nicht; ein Name nur aus Leerzeichen gilt als leer.
- `SessionStore`: Wer sich abmeldet, ist in allen Fenstern sofort beim Login, ohne Hinweis. Eine Anmeldung in einem anderen Fenster führt nur vom
  Login aus weiter, jede andere Seite bleibt stehen.
- `LoginForm` und `NewPasswordForm`: Beim nächsten Versuch behält die Meldung ihren Platz, der Knopf springt nicht.
- `BusyButton`: Der Fortschritt hebt sich deutlich vom Knopf ab; der gesperrte Knopf behält seine Farbe.
- `UserMenu`: bleibt auch bei 320 px Breite und bei großer Schrift ganz im Bild.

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
