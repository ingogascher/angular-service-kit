import { Component, computed, inject, input } from '@angular/core';
import { isActive, Router, type UrlTree } from '@angular/router';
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
  /** The point the page shown belongs to: of several, the one with the longest address, so the closest. */
  protected readonly current = computed(
    () =>
      this.groups()
        .flat()
        .map((item) => ({ item, length: this.lengthShown(item) }))
        .filter(({ length }) => length > 0)
        .sort((one, other) => other.length - one.length)[0]?.item,
  );

  readonly isEmpty = computed(() => this.groups().length === 0);

  /** The length of the longest address of the point the page shown belongs to, 0 without one. */
  private lengthShown({ address, alsoAt = [], newTab = false }: NavigationItem): number {
    const shown = newTab
      ? []
      : [address, ...alsoAt]
          // As the link does it, which forgives a slash at the end, but never with the query of the page shown.
          .map((place) => this.router.createUrlTree([place], { queryParamsHandling: 'replace' }))
          .map((tree) => ({ tree, path: this.router.serializeUrl(tree) }))
          .filter(({ tree, path }) => this.isShown(tree, path));
    return Math.max(0, ...shown.map(({ path }) => path.length));
  }

  /** The start page is only itself: every address lies below it. */
  private isShown(tree: UrlTree, path: string): boolean {
    return isActive(tree, this.router, {
      paths: path === '/' ? 'exact' : 'subset',
      queryParams: 'ignored',
    })();
  }
}
