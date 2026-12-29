import { Component, computed, inject, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionStore } from 'angular-service-kit/session';

/** One point of the navigation. */
export interface NavigationItem {
  readonly text: string;
  /** A page of the app, or with `newTab` any address. */
  readonly address: string;
  /** A line drawing in a field of 24 by 24: the `d` of an SVG path. */
  readonly icon: string;
  /** Leaves the app and opens in a new tab. */
  readonly newTab?: boolean;
  /** Only for people with this role; without it for everybody. The server has to check it all the same. */
  readonly role?: string;
}

/** The texts of the bar in the language of the app. */
export interface NavigationLabels {
  /** What this navigation is, read by screen readers. */
  readonly navigation: string;
  /** The button that opens it in a narrow window, read by screen readers and shown as a hint. */
  readonly menu: string;
  /** Follows the text of a point that opens in a new tab, read by screen readers. */
  readonly newTab: string;
}

/** The points of the app the person may use; without any there is no navigation. */
@Component({
  selector: 'kit-navigation-bar',
  imports: [MatButton, RouterLink, RouterLinkActive],
  templateUrl: './navigation-bar.html',
  styleUrls: ['../../molecules/src/line-icon.css', './navigation-bar.css'],
})
export class NavigationBar {
  readonly items = input.required<readonly NavigationItem[]>();
  readonly labels = input.required<NavigationLabels>();

  private readonly session = inject(SessionStore);
  protected readonly allowedItems = computed(() => {
    const person = this.session.person();
    return this.items().filter(({ role }) => role === undefined || role === person?.role);
  });
}
