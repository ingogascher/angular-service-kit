import { Component, input } from '@angular/core';
import { type AppLink, LinkList, type LinkListLabels } from 'angular-service-kit/organisms';

/** The texts of the page in the language of the app. */
export interface LinkPageLabels extends LinkListLabels {
  /** The heading of the page. */
  readonly title: string;
}

/** A page that leads on to others, such as the tools for running the app. */
@Component({
  selector: 'kit-link-page',
  imports: [LinkList],
  template: `
    <h1>{{ labels().title }}</h1>
    <kit-link-list [links]="links()" [labels]="labels()" />
  `,
  styleUrl: './link-page.css',
})
export class LinkPage {
  readonly links = input.required<readonly AppLink[]>();
  readonly labels = input.required<LinkPageLabels>();
}
