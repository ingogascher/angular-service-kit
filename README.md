# angular-service-kit

Angular-Bibliothek mit den allgemeinen Bausteinen für Angular-Apps — das Gegenstück zu `go-service-kit`,
`node-service-kit`, `php-service-kit` und `python-service-kit` für die Oberfläche: Anmeldung, Farbschema aus einer Konfiguration,
App-Rahmen, Umschalter für die Darstellung und die Einstellungen eines strengen Quality Gates. Das Kit enthält keinen Namen,
keine Farbe und keinen Text einer App. Lizenz: MIT (`LICENSE`).

Angular 22, Angular Material, TypeScript 6.0, Node ≥ 26 (nur zum Bauen und Prüfen).

## Einbinden

Das Paket liegt nicht auf npm. Jede Version hängt als Datei am GitHub-Release; npm installiert sie ohne Zugangsdaten:

```sh
npm install --save-exact https://github.com/ingogascher/angular-service-kit/releases/download/v0.11.2/angular-service-kit-0.11.2.tgz
```

Dazu gehören als Peer-Pakete `@angular/core`, `@angular/common`, `@angular/cdk`, `@angular/forms`, `@angular/material`,
`@angular/router` (ab 22.3.4), `rxjs` und `typescript` (6.0) sowie die Werkzeuge des Gates; die App trägt sie selbst ein, damit ihre Versionen fest sind:

```sh
npm install --save-dev --save-exact eslint@10 stylelint@18 dependency-cruiser@18 jscpd@5 knip@6 prettier@3
```

Die Regelsätze für ESLint und stylelint bringt das Kit in fester Version mit: Eine Verschärfung kommt erst mit einer neuen
Version des Kits in der App an.

### Farbschema

Die Farben stehen in `theme.config.json` im Wurzelverzeichnis der App. Pflicht sind `primary` und `background`; `secondary`
und `tertiary` leitet Material sonst aus der Primärfarbe ab. Jeder Wert ist eine Hex-Farbe:

```json
{
  "primary": "#336699",
  "background": "#202830"
}
```

```sh
npx angular-service-kit theme            # schreibt src/theme.generated.css
npx angular-service-kit theme --check    # für das Gate: rot, wenn Datei und Konfiguration nicht zusammenpassen
```

Soll der helle Modus einen anderen Ton haben als der dunkle, nennt `background` beide. Material berechnet aus dem Ton die Fläche;
für ein helles Creme passt etwa ein warmes Grau:

```json
{
  "primary": "#336699",
  "background": { "light": "#8a7f6e", "dark": "#202830" }
}
```

Eine eigene Schrift statt Roboto nennt `font`; `headingWeight` gilt für Überschriften und Titel und darf fehlen. Fehlende
Zeichen kommen aus der Systemschrift ohne Serifen. Die Dateien der Schrift bringt die App mit, etwa aus einem Paket von
Fontsource, und bindet `base.css` statt `styles.css` ein, das ist dieselbe Grundlage ohne Roboto:

```json
{ "font": { "family": "Example Sans", "headingWeight": 600 } }
```

```css
@import './theme.generated.css';
@import '@fontsource/example-sans';
@import 'angular-service-kit/base.css';
```

Meldet `knip` das Paket der Schrift als unbenutzt, gehört es statt in die CSS-Datei nach `angular.json` unter `styles`, vor
`src/styles.css`: `@import` in CSS liest `knip` nicht.

Andere Orte: `--config <datei>` und `--theme <datei>`; der Name `theme.generated.css` bleibt, nur diese Datei darf Farbwerte
enthalten. Sie liegt im Repo der App und wird nie von Hand geändert. Nach einem Update von Angular Material kann sie neu zu
erzeugen sein. In `src/styles.css`:

```css
@import './theme.generated.css';
@import 'angular-service-kit/styles.css';
```

### Bausteine

```html
<kit-app-shell>
  <img kitAppIcon alt="" src="icon.svg" />
  <span kitAppName>Name der App</span>
  <kit-appearance-switcher kitAppActions [labels]="labels" />
  <router-outlet />
</kit-app-shell>
```

| Import                                              | Was                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `angular-service-kit/theme`                         | `AppearanceStore`: `appearance()` ist `'light'` oder `'dark'`, wie die Seite gerade aussieht; `choice()` die Auswahl (`'light'`, `'dark'`, `'device'`); `choose(…)` wählt und merkt sich die Auswahl auf dem Gerät                                                                                                                                                                                    |
| `angular-service-kit/session`                       | Anmeldestatus, Schutz der Seiten, `sessionInterceptor`: _Anmeldung_                                                                                                                                                                                                                                                                                                                                   |
| `angular-service-kit/accounts`                      | `AccountRole`, die Rollen für `AccountManager`: _Konten verwalten_                                                                                                                                                                                                                                                                                                                                    |
| `angular-service-kit/dialog`                        | `openDialog(…)`: _Dialoge_                                                                                                                                                                                                                                                                                                                                                                            |
| `angular-service-kit/molecules`                     | `RetryMessage`, `<kit-retry-message [labels] [busy] [tone] (retry)>`: Meldung mit „Erneut versuchen“, mit `tone="hint"` als neutraler Hinweis; `Notice`, `<kit-notice [text] [tone]>`: Meldung, angekündigt für Vorleseprogramme; `BusyButton`, `<kit-busy-button [text] [busy] [disabled] (pressed)>`: gesperrt mit Fortschritt, solange etwas läuft                                                 |
| `angular-service-kit/molecules/appearance-switcher` | `AppearanceSwitcher`, `<kit-appearance-switcher [labels]>`: Umschalter für die Darstellung                                                                                                                                                                                                                                                                                                            |
| `angular-service-kit/molecules/password-field`      | `PasswordField`, `<kit-password-field [field] [label] [labels] [autocomplete] [hint]>`, alles außer `hint` Pflicht: Feld für ein Passwort mit Anzeigen und Verdecken, auf Wunsch mit Hinweis darunter                                                                                                                                                                                                 |
| `angular-service-kit/organisms`                     | `UserMenu`, `<kit-user-menu [labels]>`: Name, Inhalt der App, Abmelden; `SignOutButton`, `<kit-sign-out-button [labels]>`; `NavigationBar`, `<kit-navigation-bar [items] [labels]>`: _Navigation_; `LinkList`, `<kit-link-list [links] [labels] [current]>`: Links mit Symbol untereinander, auf Wunsch in neuem Tab, `current` hebt einen hervor                                                     |
| `angular-service-kit/organisms/account-manager`     | `AccountManager`, `<kit-account-manager [labels] [roles]>`: _Konten verwalten_                                                                                                                                                                                                                                                                                                                        |
| `angular-service-kit/organisms/carousel`            | `Carousel`, `<kit-carousel [labels] [(page)]>`, mit `<kit-carousel-page>` je Seite: _Blättern_                                                                                                                                                                                                                                                                                                        |
| `angular-service-kit/organisms/login-form`          | `LoginForm`, `<kit-login-form [labels]>`                                                                                                                                                                                                                                                                                                                                                              |
| `angular-service-kit/organisms/password-dialog`     | `PasswordDialog`: das eigene Passwort ändern, von jeder Seite aus: _Dialoge_                                                                                                                                                                                                                                                                                                                          |
| `angular-service-kit/organisms/snap-list`           | `SnapList`, `<kit-snap-list (shown) (moving)>`, mit `<kit-snap-item>` je Eintrag: _Einrastende Liste_                                                                                                                                                                                                                                                                                                 |
| `angular-service-kit/organisms/new-password-form`   | `NewPasswordForm`, `<kit-new-password-form [labels] (changed)>`; was die App hineinlegt, steht neben dem Knopf; mit `newPasswordHint` in den `labels` steht die Passwortregel schon vor dem Absenden am Feld                                                                                                                                                                                          |
| `angular-service-kit/templates`                     | `AppShell`, `<kit-app-shell [home]>`: Kopfzeile mit den Plätzen `kitAppIcon`, `kitAppName`, `kitAppActions`, dazu `kitAppNavigation` für die Navigation, dann der übrige Inhalt; `LinkPage`, `<kit-link-page [links] [labels]>`: Seite mit Überschrift und Links, etwa zu den Werkzeugen für den Betrieb; `StandalonePage`, `<kit-standalone-page>`: Seite ohne Kopfzeile mit dem Platz `kitPageIcon` |
| `angular-service-kit/testing`                       | `setDevice('light' \| 'dark')` und `shownAppearance()` für Tests mit Vitest im Browser (Playwright, Chromium); braucht `vitest` als Peer-Paket                                                                                                                                                                                                                                                        |

Alle Texte kommen von der App, als Pflicht-Eingabe `labels`; die Typen (`LoginLabels`, …) nennen, welche.

Passwortfeld und Formulare haben eigene Einstiegspunkte, weil sie Angular Forms mitbringen. Lädt die App ihre Seiten erst bei Bedarf
(`loadComponent`), zählen sie nicht zum JavaScript beim Start. Der Umschalter für die Darstellung
lässt sich mit `@defer` nach dem Start laden; im Benutzermenü sieht man ihn erst, wenn es offen ist.

Die gespeicherte Auswahl wirkt, sobald `AppearanceStore` benutzt wird, etwa durch den Umschalter.

### Navigation

```html
<kit-app-shell home="/">
  <img kitAppIcon alt="" src="icon.svg" />
  <span kitAppName>Name der App</span>
  <kit-navigation-bar kitAppNavigation [items]="items" [labels]="navigationLabels" />
  <router-outlet />
</kit-app-shell>
```

```ts
readonly items: NavigationItem[] = [
  { text: 'Übersicht', address: '/', icon: 'M4 11 12 4l8 7v9H4z', alsoAt: ['/reports'] },
  { text: 'Betrieb', address: '/operations', icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2', role: 'admin' },
];
readonly navigationLabels: NavigationLabels = {
  navigation: 'Hauptnavigation',
  menu: 'Navigation öffnen',
  newTab: 'öffnet in neuem Tab',
};
```

- Ab 840 px Fensterbreite steht sie links neben der Seite. Darunter öffnet ein Menüknopf links in der Kopfzeile sie über der Seite; ein Punkt, ein Tipp
  daneben, Escape und „Zurück“ schließen sie.
- Hat die Person keinen Punkt oder gibt es keine `NavigationBar`, gibt es auch keinen Menüknopf.
- Punkte mit `role` sehen nur Personen mit dieser Rolle, unten und abgetrennt.
- `icon` ist das `d` eines SVG-Pfads in einem Feld von 24 mal 24, gezeichnet als Linie in der Farbe des Textes.
- Hervorgehoben ist der Punkt, dessen Adresse gezeigt wird, auch darunter (`/orders/17` gehört zu `/orders`); bei `/` nur die Startseite selbst. `alsoAt`
  nennt weitere Adressen, die samt allem darunter zu dem Punkt gehören. Passen mehrere Punkte, ist es der mit der längsten passenden Adresse.
- `home` macht Icon und Name zum Link; das Bild bekommt dann `alt=""`, der Name benennt den Link.
- Kopfzeile und Navigation bleiben beim Scrollen stehen. `base.css` und `styles.css` halten darum oben Platz frei, wenn ein Element den Fokus bekommt oder
  ein Link im Browser zu einer Stelle springt. Der `ViewportScroller` von Angular beachtet das nicht: Dort setzt die App `setOffset`.
- Die Links kommen gleich nach dem Start der App, damit sie dessen JavaScript nicht vergrößern. Ihr Platz ist von Anfang an frei.
- Der Rahmen braucht `provideRouter`.

### Einrastende Liste

```html
<kit-app-shell>
  <span kitAppName>Name der App</span>
  <kit-snap-list (shown)="loadMoreAfter($event)" (moving)="moving.set($event)">
    @for (entry of entries(); track entry.id) {
    <kit-snap-item><!-- beliebiger Inhalt --></kit-snap-item>
    }
  </kit-snap-list>
</kit-app-shell>
```

- `kit-snap-item` steht als direktes Kind in der Liste, der eigene Baustein der App darin.
- Jeder Eintrag füllt die Seite unter der Kopfzeile, neben der Navigation. Ist sein Inhalt höher, ist er es auch; dann geht es erst durch seinen Rest.
- Ein Wisch führt höchstens einen Eintrag weiter. Pfeil hoch und runter wirken ohne vorherigen Klick, nicht aber in Eingabefeldern, Menüs und Dialogen.
- `shown` nennt die Stelle des Eintrags in der Mitte, ab 0, beim Start und nach jedem Wechsel. Neue Einträge
  kommen am Ende dazu und lassen den gezeigten stehen; eine geänderte Reihenfolge davor meldet `shown` nicht.
- Verlässt der Eintrag mit dem Fokus die Seite oder fällt er weg, geht der Fokus auf den gezeigten über.
- Ein Eintrag, der stehen bleibt, während vor ihm neue dazukommen, bleibt auch gezeigt. Steht am Ende ein Ladekreis als eigener Eintrag, bekommt er nach
  jeder Antwort ein neues Element (`@for` mit der Zahl der Einträge als `track`), sonst geht die Liste mit ihm an den neuen vorbei.
- `moving` meldet, ob die Liste unterwegs ist oder ein Finger auf ihr liegt. Einträge erst einfügen oder wegnehmen, wenn es `false` meldet: Während der
  Bewegung kann der Browser sonst auf einen früheren Eintrag zurückspringen.
- Jeder Eintrag braucht etwas, das den Fokus bekommen kann, etwa einen Link; sonst ist die Liste nicht in jedem Browser mit der Tastatur erreichbar.
- Die Liste füllt das nächste Element mit `position: relative`; im App-Rahmen ist das die Seite.

### Blättern

```html
<kit-carousel [labels]="labels" [(page)]="page">
  @for (picture of pictures(); track picture.id) {
  <kit-carousel-page><img [src]="picture.address" [alt]="picture.description" /></kit-carousel-page>
  }
</kit-carousel>
```

- Pfeil links und rechts wirken ohne vorherigen Klick, solange die Mitte des Bausteins auf dem Bildschirm ist, nicht aber in Eingabefeldern, Menüs und
  Dialogen. Bei nur einer Seite gibt es weder Knöpfe noch einen Halt für die Tastatur.
- `page` ist die gezeigte Seite, ab 0. Kommen Seiten dazu oder fallen welche weg, setzt die App `page` im selben Zug auf die richtige Stelle.
- Seiten, die nicht zu sehen sind, sind für Tastatur und Bildschirmleser nicht erreichbar. Was beim Blättern angesagt wird, bestimmt die App.
- In einer einrastenden Liste blättert er waagerecht, die Liste weiter senkrecht.

### Dialoge

`openDialog(injector, Baustein, { data, focusAfterwards })` öffnet einen Dialog von Angular Material, den auch „Zurück“ von Browser oder
Betriebssystem schließt, ohne die Seite zu verlassen. Er schließt sich mit dem Baustein, der ihn öffnet, und findet dessen Dienste. `focusAfterwards`
nennt, was danach den Fokus bekommt, wenn der gedrückte Knopf dann nicht mehr da ist, etwa ein Menüpunkt. Der Rahmen der App ist `AppShell`; er räumt
beim Start auf, was ein offener Dialog im Verlauf hinterlassen hat. Mit `withInMemoryScrolling` und `scrollPositionRestoration` springt die Seite beim
Schließen nach oben; die App verzichtet darauf.

Das eigene Passwort im Benutzermenü ändern:

```html
<kit-user-menu #menu kitAppActions [labels]="menuLabels">
  <button matButton type="button" (click)="menu.close(); changePassword()">Passwort ändern</button>
</kit-user-menu>
```

```ts
protected async changePassword(): Promise<void> {
  const [{ openDialog }, { PasswordDialog }] = await Promise.all([
    import('angular-service-kit/dialog'),
    import('angular-service-kit/organisms/password-dialog'),
  ]);
  // Erst muss das Menü weg sein: Es gibt den Fokus an seinen Knopf zurück.
  afterNextRender(() => openDialog(this.injector, PasswordDialog, { data: PASSWORD_LABELS }), {
    injector: this.injector,
  });
}
```

Danach bleibt die Person auf ihrer Seite und dieses Gerät angemeldet.

### Installieren, Start ohne Netz, neue Version

**Installieren.** Die App bringt Manifest und Icons mit, das Kit den Dialog. Auf der Seite, auf der er erscheinen soll:

```html
<kit-install-prompt [labels]="installLabels" />
```

```ts
// app.config.ts: hört von Anfang an zu, weil Chrome die Installation schon beim Login anbieten kann
providers: [provideInstallOffer()];
```

- iPhone in Safari: die Schritte „Teilen“, „Zum Home-Bildschirm“, „Hinzufügen“. Android in Chrome: ein Knopf, sobald Chrome die Installation anbietet. Andere
  Browser und die installierte App: kein Dialog.
- Einmal geschlossen, kommt er in diesem Browser nicht wieder; verlässt man nur die Seite, schon.

**Start ohne Netz.** Ist der Server beim Öffnen nicht erreichbar, antwortet er mit einem Fehler oder 10 Sekunden lang gar nicht, erscheint
`/offline/index.html` der App.

```ts
// main.ts: was keine Seite der App ist, bleibt unberührt
registerOfflinePage({ notPages: ['/api', '/auth'] });
```

- Seite, Bilder, Schrift und Texte liefert die App, alles unter `/offline/`. Aus `browser/` des Kits kopiert `angular.json` `offline-worker.js` nach `/`, `offline.js`,
  `offline.css` und `appearance.js` nach `/offline/`, dazu die `theme.generated.css` der App.
- Die Seite nennt jede Datei in `href` oder `src` mit voller Adresse (`/offline/…`), eine Schrift über `<link rel="preload">`. Genau diese Dateien liegen
  danach auf dem Gerät, sonst nichts. Ein `<base>` darf sie nicht haben.
- Ihr Inhalt liegt in `<main>`: `<h1>`, die Meldung als `<p>` und ein Knopf, der es erneut versucht. Ein leeres `<meta name="theme-color">` bekommt die Farbe
  der Seite. Bilder mit der Klasse `light` oder `dark` erscheinen nur in dieser Darstellung.
- Tests mit Playwright, die Antworten nachstellen, brauchen `serviceWorkers: 'block'`.

**Neue Version.** `provideNewVersion()` fragt alle 15 Minuten nach der `index.html`, nach längerer Pause sofort bei der Rückkehr. Nennt sie andere Dateien als
die offene Seite, ist `NewVersion.available()` wahr. Wann geladen wird, entscheidet die App, etwa in einem Guard:

```ts
if (newVersion.available()) {
  newVersion.open(state.url);
  return false;
}
```

Von selbst lädt das Kit nur in einem Fall: Holt der Browser nach „Zurück“ die für die neue Version verlassene Seite aus seinem Zwischenspeicher, öffnet es
sie neu.

Voraussetzung sind Dateinamen mit Hash (`outputHashing`) und ein Server, der die `index.html` nicht veralten lässt (`Cache-Control: no-cache`).

### Konten verwalten

```html
<h1>Benutzerverwaltung</h1>
<kit-account-manager [labels]="labels" [roles]="roles" />
```

```ts
readonly roles: AccountRole[] = [
  { value: 'user', text: 'Person', assign: 'Admin-Rolle nehmen' },
  { value: 'admin', text: 'Admin', assign: 'Zum Admin machen' },
];
```

- Liste der Konten nach Namen, je Konto ein Menü: Rolle ändern, sperren, entsperren, Passwort zurücksetzen, löschen. Die erste Rolle ist beim Anlegen
  vorgewählt.
- Gebaut für die Wege unter `/auth/users` aus dem Dienst `auth` von `go-service-kit`, zum Löschen `DELETE /auth/users/{id}`; wer sie benutzen darf, entscheidet der Server. Die Seite
  schützt die App mit einem eigenen Guard, damit andere sie nicht sehen.
- Das Startpasswort erzeugt der Browser: 16 zufällige Zeichen ohne leicht verwechselbare. Es steht nur in dem Dialog; geschlossen ist es weg.

### Anmeldung

Gebaut für das Gateway aus `go-service-kit` ab 0.14.0: `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh`, `POST /auth/logout`,
`POST /auth/password`. Das Token bleibt in einem Cookie, das kein Skript lesen kann.

```ts
// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([sessionInterceptor])),
    // nur bei anderen Adressen als `/`, `/login` und `/new-password`
    provideSession({ login: '/anmelden' }),
  ],
};

// app.routes.ts
export const routes: Routes = [
  {
    path: 'anmelden',
    canActivate: [loginGuard],
    loadComponent: async () => (await import('./login-page')).LoginPage,
  },
  {
    path: 'new-password',
    canActivate: [newPasswordGuard],
    loadComponent: async () => (await import('./new-password-page')).NewPasswordPage,
  },
  {
    path: '',
    component: Frame, // <kit-app-shell> mit Benutzermenü, Navigation und <router-outlet />
    canActivate: [signedInGuard],
    children: [{ path: '', pathMatch: 'full', component: StartPage }],
  },
  { path: '**', redirectTo: '' },
];
```

```html
<!-- app.html -->
@if (session.unreachable()) {
<kit-standalone-page>
  <kit-retry-message [labels]="labels" [busy]="session.checking()" (retry)="session.check()" />
</kit-standalone-page>
}
<div [hidden]="session.unreachable()"><router-outlet /></div>
```

```html
<!-- frame.html -->
<kit-app-shell>
  <span kitAppName>Name der App</span>
  <kit-user-menu kitAppActions [labels]="menuLabels">
    <kit-appearance-switcher [labels]="appearanceLabels" />
  </kit-user-menu>
  <kit-navigation-bar kitAppNavigation [items]="items" [labels]="navigationLabels" />
  <router-outlet />
</kit-app-shell>
```

```ts
readonly items: NavigationItem[] = [
  { text: 'Übersicht', address: '/', icon: 'M4 11 12 4l8 7v9H4z' },
  { text: 'Betrieb', address: '/admin/', icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2', newTab: true, role: 'admin' },
];
```

- Solange beim Öffnen nicht feststeht, ob jemand angemeldet ist, warten die Guards; `session.unreachable()` sagt, dass der Server nicht
  antwortet. Erst danach öffnet die Seite oder der Login. Dasselbe gilt, wenn das Passwort geändert ist und die Anmeldung sich
  danach nicht erneuern lässt; darum verbirgt die App so lange die offene Seite.
- Beim Zurückkehren in das Fenster fragt das Kit nach, auch auf dem Login: Es folgt einer Anmeldung und einem neuen Passwort in
  einem anderen Fenster. Eine Anmeldung dort führt nur vom Login aus weiter; eine Seite ohne Anmeldepflicht bleibt stehen.
- Ein Abmelden gilt sofort in allen Fenstern der App: Sie zeigen den Login ohne Hinweis. Die Fenster sagen es einander über einen
  `BroadcastChannel`, ohne Angaben zur Person; kann der Browser das nicht, folgt das andere Fenster beim Zurückkehren, dann mit Hinweis.
- Zu viele Versuche (429) zeigen die Wartezeit aus `Retry-After` in Sekunden; ohne brauchbaren Wert gilt die Antwort als Störung.
- `sessionInterceptor` achtet auf Anfragen an die eigene Adresse: 401 führt zum Login mit Hinweis und danach zurück auf dieselbe Seite;
  403 mit dem Code `password_change_required` erneuert die Anmeldung und führt nur bei weiter nötiger Änderung zu „Neues Passwort“.
- Meldet sich in derselben Seite jemand anderes an, lädt das Kit die App neu: Im Speicher bleibt nichts von der vorigen Person. In Tests
  ersetzt ein eigener Wert für `OPEN_ANEW` das Neuladen. Was die App selbst im Browser speichert, räumt sie selbst auf.
- Guards und Rollen der Navigation blenden nur aus; das Recht prüft der Server.

### Darstellung vom ersten Bild an

Bis Angular startet, folgt die Seite sonst dem Gerät und blitzt nach einem Neuladen kurz in der falschen Helligkeit auf. Das
Paket bringt dafür `browser/appearance.js` mit: Es liest die gespeicherte Auswahl und setzt `color-scheme`; ohne Auswahl, bei
einem unbekannten Wert oder gesperrtem Speicher tut es nichts. Die App liefert die Datei selbst aus, ein Skript in der Seite
ist nicht nötig (`Content-Security-Policy: script-src 'self'` genügt). In `angular.json` unter `assets` des Builds:

```json
{ "glob": "appearance.js", "input": "node_modules/angular-service-kit/browser", "output": "/" }
```

In `src/index.html` im `<head>`, nach `<base href="/">`, ohne `defer`, `async` und `type="module"`, damit es vor dem ersten
Bild läuft:

```html
<script src="appearance.js"></script>
```

Der Build von Angular fügt mit seinen Voreinstellungen selbst ein Skript in die Seite ein (kritische Stile); eine strenge
Richtlinie blockiert es, und die Stile laden nicht. Mit ihr gehört in den Build:

```json
{
  "optimization": {
    "scripts": true,
    "styles": { "minify": true, "inlineCritical": false },
    "fonts": true
  }
}
```

Der Name der Datei trägt keinen Hash: Der Webserver soll sie nicht dauerhaft zwischenspeichern lassen.

### Einstellungen des Gates

Die App schreibt nur Verweise, keine eigene Fassung. `package.json` der App hat `"type": "module"`.

`tsconfig.json` (TypeScript und Angular-Compiler):

```json
{ "extends": "angular-service-kit/tsconfig.json", "include": ["src/**/*.ts"] }
```

`include` ist nötig: Einstellungen von Werkzeugen im Wurzelverzeichnis (`playwright.config.ts`) prüft ESLint ohne `tsconfig.json`.

`eslint.config.js` (Code, Templates, Tests), Aufruf `eslint --max-warnings=0 .`:

```js
import { createEslintConfig } from 'angular-service-kit/eslint';

export default createEslintConfig({ tsconfigRootDir: import.meta.dirname, prefix: 'app' });
```

`stylelint.config.js`, Aufruf `stylelint --max-warnings=0 "src/**/*.{css,scss,sass,less}"`:

```js
export default { extends: ['angular-service-kit/stylelint'] };
```

Stile gibt es nur in CSS. ESLint meldet eine Komponente mit einer anderen Stil-Datei, stylelint jede andere Stil-Datei, die es
findet; deshalb nennt der Aufruf auch die übrigen Endungen.

Format, Aufruf `prettier --check .`, als Verweis in `package.json`:

```json
{ "prettier": "angular-service-kit/prettier.json" }
```

In `.prettierignore` steht `theme.generated.css`: Das Farbschema bleibt so, wie es erzeugt wird, sonst ist `theme --check` rot.

`.dependency-cruiser.js`, Aufruf `depcruise src`:

```js
export { default } from 'angular-service-kit/dependency-cruiser';
```

- Slices liegen unter `features/<name>/`; keiner importiert aus einem anderen. `shared/` kennt keinen Slice.
- Die Stufen `theme`, `atoms`, `molecules`, `organisms`, `templates`, `pages` importieren nie aus einer höheren.

Dazu ohne Datei in der App:

| Aufruf                                                                  | Prüft                                                                                                 |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `jscpd --config node_modules/angular-service-kit/config/jscpd.json src` | doppelter Code, Schwelle 0 %                                                                          |
| `knip`                                                                  | toter Code; knip ist ohne Konfiguration am strengsten                                                 |
| `angular-service-kit audit`                                             | bekannte Lücken; Ausnahmen in `audit-exceptions.json` (Kennung → Grund)                               |
| `angular-service-kit budget --app dist/<app>/browser --limit 170`       | JavaScript beim Start der gebauten App, komprimiert, in KB; rot über der Grenze und ohne jedes Skript |
| `angular-service-kit outdated`                                          | veraltete Pakete; Ausnahmen in `outdated-exceptions.json` (Paket → Grund)                             |

`budget` zählt jedes Skript, das die `index.html` nennt, einmal. Die Start-Chunks stehen dort als `modulepreload`; wer das im Build
abschaltet (`preloadInitial: false`), misst zu wenig.

Eine Regel lässt sich nur mit Begründung abschalten:
`// eslint-disable-next-line <regel> -- <grund>`, in Stilen `/* stylelint-disable-next-line <regel> -- <grund> */`.
`no-experimental` gilt auch für fremde Pakete; `userEvent` aus `vitest/browser` braucht deshalb eine Begründung.

## Katalog

`make storybook` zeigt jede Komponente unter <http://127.0.0.1:6006> (anderer Port: `STORYBOOK_PORT=…`). Jede Komponente
`x.ts` braucht daneben `x.stories.ts`. Die Farben des Katalogs sind erfunden und stehen in `.storybook/theme.config.json`;
`make theme` erzeugt daraus das Farbschema.

## Gegenbeispiele

`gate-examples/` ist eine kleine App, an der die Tests die Einstellungen des Gates prüfen. Eine Datei, die absichtlich gegen
eine Regel verstößt, trägt `.counterexample.` im Namen (`named-color.counterexample.css`,
`type-assertion-in-test.counterexample.spec.ts`); alle anderen Dateien dort sind erlaubt. Die normale Prüfung des Kits lässt
`gate-examples/` aus. Die Einstellungen selbst kennen die Kennzeichnung nicht: In einer App nimmt der Name keine Datei von der
Prüfung aus.

## Quality Gate

Alles läuft im Dev-Container (`make dev-up` baut ihn mit den Paketen aus `package-lock.json` und einem Browser,
`make dev-down` entfernt ihn), nie mit lokalem Node.

| Befehl            | Was                                                                              |
| ----------------- | -------------------------------------------------------------------------------- |
| `make quality`    | komplettes Gate: cs → audit → tests — vor jedem Push und jedem Tag               |
| `make quality-ci` | dasselbe Gate wie in der CI: veraltete Abhängigkeiten warnen nur                 |
| `make cs-fast`    | schnelle Prüfung ohne Typprüfung und Tests                                       |
| `make tests`      | alle Tests und der Bau des Pakets                                                |
| `make format`     | Lint-Befunde und Format korrigieren                                              |
| `make package`    | `dist/angular-service-kit-<version>.tgz`, genau die Datei für das GitHub-Release |
| `make lock`       | `package-lock.json` nach einer Änderung an einem Manifest nachziehen             |
| `make help`       | alle Ziele                                                                       |

Die Schritte: `lint` (eslint, stylelint, prettier, hadolint), `typecheck` (ngc und tsc), `dead-code` (knip), `duplication`
(jscpd), `architecture` (dependency-cruiser), `policy` (jede Komponente im Katalog, Farbschema des Katalogs passt),
`deps-audit`, `secrets` (gitleaks über die Historie), `outdated`, `test-unit` (Befehle und Einstellungen), `test-ui`
(Komponenten in Chromium ohne Fenster), `test-e2e` (jeder Eintrag des Katalogs in hell und dunkel nach WCAG 2.2 AA).
`complexity`, `test-integration`, `test-contract` und `coverage` entfallen als eigene Schritte; `make` nennt je den Grund.
Mit `make test-unit FILTER=…` und `make test-ui FILTER=…` läuft nur, was zum Namen passt.

Alle Versionen sind fest. `.npmrc` nimmt nur Versionen, die mindestens 7 Tage veröffentlicht sind. Die CI
(`.github/workflows/ci.yml`) fährt `make quality-ci` beim Versions-Tag (`v*`) und von Hand.

### Neue Version

Version in `projects/angular-service-kit/package.json` und `CHANGELOG.md` setzen, `make lock`, Gate, Tag `vX.Y.Z`,
`make package`, die Datei an das Release hängen:

```sh
gh release create vX.Y.Z dist/angular-service-kit-X.Y.Z.tgz
```
