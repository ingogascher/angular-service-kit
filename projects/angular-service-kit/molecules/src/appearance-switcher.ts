import { Component, inject, input } from '@angular/core';
import {
  MatButtonToggle,
  type MatButtonToggleChange,
  MatButtonToggleGroup,
} from '@angular/material/button-toggle';
import { AppearanceStore, isAppearanceChoice } from 'angular-service-kit/theme';

/** The texts of the switcher in the language of the app; read by screen readers, shown as a hint on the buttons. */
export interface AppearanceLabels {
  readonly group: string;
  readonly light: string;
  readonly dark: string;
  readonly device: string;
}

/** Switches the page between light, dark and the setting of the device. */
@Component({
  selector: 'kit-appearance-switcher',
  imports: [MatButtonToggle, MatButtonToggleGroup],
  templateUrl: './appearance-switcher.html',
  styleUrls: ['./line-icon.css', './appearance-switcher.css'],
})
export class AppearanceSwitcher {
  readonly labels = input.required<AppearanceLabels>();

  protected readonly store = inject(AppearanceStore);

  protected chooseAppearance({ value }: MatButtonToggleChange): void {
    const choice: unknown = value;
    if (isAppearanceChoice(choice)) {
      this.store.choose(choice);
    }
  }
}
