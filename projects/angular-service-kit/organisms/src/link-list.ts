import { Location } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import {
  type AppLink,
  LinkItems,
  type LinkListLabels,
} from 'angular-service-kit/organisms/link-items';

export type { AppLink, LinkListLabels };

/** Links of the app, one below the other. They come right after the start of the app, not with it. */
@Component({
  selector: 'kit-link-list',
  imports: [LinkItems],
  templateUrl: './link-list.html',
  styleUrl: './link-list.css',
})
export class LinkList {
  readonly links = input.required<readonly AppLink[]>();
  readonly labels = input.required<LinkListLabels>();
  /** The one of the links that stands for the page shown. */
  readonly current = input<AppLink>();

  private readonly location = inject(Location);

  /** For a link the router knows nothing about: an app may lie below another address than `/`. */
  protected addressOf({ address, newTab = false }: AppLink): string {
    return newTab ? address : this.location.prepareExternalUrl(address);
  }
}
