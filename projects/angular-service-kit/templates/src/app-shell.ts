import { Component } from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';

/**
 * The frame of an app: a header above the page. The app fills it through attributes on its own elements:
 * `kitAppIcon`, `kitAppName` and `kitAppActions`; everything else is the page itself.
 */
@Component({
  selector: 'kit-app-shell',
  imports: [MatToolbar],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  constructor() {
    throw new Error('not implemented');
  }
}
