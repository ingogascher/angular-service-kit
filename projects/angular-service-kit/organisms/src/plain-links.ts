import { Location } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import type { AppLink, LinkListLabels } from 'angular-service-kit/organisms/link-items';

/** Links of the app without the router and without Angular Material. They load the page anew. */
@Component({
  selector: 'kit-plain-links',
  templateUrl: './plain-links.html',
})
export class PlainLinks {
  readonly links = input.required<readonly AppLink[]>();
  readonly labels = input.required<LinkListLabels>();

  private readonly location = inject(Location);

  /** For a link the router knows nothing about: an app may lie below another address than `/`. */
  protected addressOf({ address, newTab = false }: AppLink): string {
    return newTab ? address : this.location.prepareExternalUrl(address);
  }
}
