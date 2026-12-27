import { Component } from '@angular/core';

/**
 * A page without the header of the app, for what comes before it: signing in, a new password, no answer from the
 * server. The icon of the app goes into the place `kitPageIcon`, everything else below it.
 */
@Component({
  selector: 'kit-standalone-page',
  template: `
    <main>
      <ng-content select="[kitPageIcon]" />
      <ng-content />
    </main>
  `,
  styleUrl: './standalone-page.css',
})
export class StandalonePage {}
