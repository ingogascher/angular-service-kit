import { Component, computed, inject, input } from '@angular/core';
import { isActive, Router } from '@angular/router';
import { SessionStore } from 'angular-service-kit/session';
import { type AppLink, LinkList, type LinkListLabels } from './link-list';

/** One point of the navigation. */
export interface NavigationItem extends AppLink {
  /**
   * Only for people with this role; without it for everybody. Points with a role stand apart at the bottom. The server has
   * to check it all the same.
   */
  readonly role?: string;
  /** Further addresses that belong to this point, each with everything below it. */
  readonly alsoAt?: readonly string[];
}

/** The texts of the navigation in the language of the app. */
export interface NavigationLabels extends LinkListLabels {
  /** What this navigation is, read by screen readers. */
  readonly navigation: string;
  /** The button that opens it in a narrow window, read by screen readers and shown as a hint. */
  readonly menu: string;
}

/** The points of the app the person may use, one below the other; without any there is no navigation. */
@Component({
  selector: 'kit-navigation-bar',
  imports: [LinkList],
  templateUrl: './navigation-bar.html',
  styleUrl: './navigation-bar.css',
})
export class NavigationBar {
  readonly items = input.required<readonly NavigationItem[]>();
  readonly labels = input.required<NavigationLabels>();

  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  /** The points for everybody, then those for the role of the person. */
  protected readonly groups = computed(() => {
    const forEverybody = this.items().filter(({ role }) => role === undefined);
    const personRole = this.session.person()?.role;
    const forRole = this.items().filter(({ role }) => role !== undefined && role === personRole);
    return [forEverybody, forRole].filter((group) => group.length > 0);
  });
  protected readonly current = computed(() =>
    this.groups()
      .flat()
      .find((item) => this.isShown(item)),
  );

  readonly isEmpty = computed(() => this.groups().length === 0);

  /** Whether the page shown belongs to the point. The start page is only itself: every address lies below it. */
  private isShown({ address, alsoAt = [], newTab = false }: NavigationItem): boolean {
    return (
      !newTab &&
      [address, ...alsoAt].some((place) =>
        isActive(place, this.router, {
          paths: place === '/' ? 'exact' : 'subset',
          queryParams: 'ignored',
        })(),
      )
    );
  }
}
