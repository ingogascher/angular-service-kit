import { Component, input } from '@angular/core';
import { MatListItem, MatListItemIcon, MatListItemMeta, MatNavList } from '@angular/material/list';
import { RouterLink } from '@angular/router';

/** A link with an icon. */
export interface AppLink {
  readonly text: string;
  /** A page of the app, or with `newTab` any address. */
  readonly address: string;
  /** A line drawing in a field of 24 by 24: the `d` of an SVG path. */
  readonly icon: string;
  /** Leaves the app and opens in a new tab. */
  readonly newTab?: boolean;
}

/** The texts of the list in the language of the app. */
export interface LinkListLabels {
  /** Follows the text of a link that opens in a new tab, read by screen readers. */
  readonly newTab: string;
}

/** The links of a `LinkList`, which loads them after the start of the app: the lists of Material bring all of its forms along. */
@Component({
  selector: 'kit-link-items',
  imports: [MatListItem, MatListItemIcon, MatListItemMeta, MatNavList, RouterLink],
  templateUrl: './link-items.html',
  styleUrls: ['../../molecules/src/line-icon.css', './link-items.css'],
})
export class LinkItems {
  readonly links = input.required<readonly AppLink[]>();
  readonly labels = input.required<LinkListLabels>();
  /** The one of the links that stands for the page shown. */
  readonly current = input<AppLink>();
}
