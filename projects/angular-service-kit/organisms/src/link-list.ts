import { Component, input } from '@angular/core';
import {
  type AppLink,
  LinkItems,
  type LinkListLabels,
} from 'angular-service-kit/organisms/link-items';
import { PlainLinks } from './plain-links';

export type { AppLink, LinkListLabels };

/** Links of the app, one below the other. They come right after the start of the app, not with it. */
@Component({
  selector: 'kit-link-list',
  imports: [LinkItems, PlainLinks],
  templateUrl: './link-list.html',
  styleUrl: './link-list.css',
})
export class LinkList {
  readonly links = input.required<readonly AppLink[]>();
  readonly labels = input.required<LinkListLabels>();
  /** The one of the links that stands for the page shown. */
  readonly current = input<AppLink>();
}
