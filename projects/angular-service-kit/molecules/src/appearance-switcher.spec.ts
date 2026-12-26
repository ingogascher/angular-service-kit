import { inputBinding } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { beforeEach, describe, expect, it } from 'vitest';
import { type AppearanceChoice, AppearanceStore } from 'angular-service-kit/theme';
import { type AppearanceLabels, AppearanceSwitcher } from './appearance-switcher';
import { setDevice, shownAppearance } from './testing/device';

const LABELS: AppearanceLabels = {
  group: 'appearance',
  light: 'always light',
  dark: 'always dark',
  device: 'like the device',
};

/** The page with the switcher, as after opening or reloading it: only what the browser stores is left. */
async function openPage(): Promise<void> {
  TestBed.resetTestingModule();
  document.documentElement.removeAttribute('style');
  const fixture = TestBed.createComponent(AppearanceSwitcher, {
    bindings: [inputBinding('labels', () => LABELS)],
  });
  await fixture.whenStable();
}

const option = (choice: AppearanceChoice) =>
  page.getByRole('radio', { name: LABELS[choice], exact: true });

async function openPageWithChoice(choice: AppearanceChoice | undefined): Promise<void> {
  await openPage();
  if (choice !== undefined) {
    await option(choice).click();
  }
}

describe('AppearanceSwitcher', () => {
  beforeEach(async () => {
    localStorage.clear();
    await setDevice('light');
  });

  it.each([
    { before: undefined, choice: 'dark', shown: 'dark' },
    { before: 'dark', choice: 'light', shown: 'light' },
    { before: 'dark', choice: 'device', shown: 'light' },
  ] as const)(
    '001 TC-002: chosen before: $before, choosing $choice shows $shown at once',
    async ({ before, choice, shown }) => {
      // given
      await openPageWithChoice(before);

      // when
      await option(choice).click();

      // then
      await expect.poll(shownAppearance).toBe(shown);
    },
  );

  it.each([
    { before: undefined, shown: 'dark', selected: 'device' },
    { before: 'light', shown: 'light', selected: 'light' },
  ] as const)(
    '001 TC-003: chosen before: $before, the device turns dark and the page is $shown',
    async ({ before, shown, selected }) => {
      // given
      await openPageWithChoice(before);

      // when
      await setDevice('dark');

      // then
      await expect.element(option(selected)).toBeChecked();
      await expect.poll(shownAppearance).toBe(shown);
      await expect.poll(() => TestBed.inject(AppearanceStore).appearance()).toBe(shown);
    },
  );

  it('001 TC-004: the choice survives a reload', async () => {
    // given
    await openPageWithChoice('dark');

    // when
    await openPage();

    // then
    await expect.poll(shownAppearance).toBe('dark');
    await expect.element(option('dark')).toBeChecked();
  });

  it('001 TC-005: the keyboard alone is enough', async () => {
    // given
    await openPage();

    // when
    // eslint-disable-next-line @angular-eslint/no-experimental -- userEvent belongs to Vitest, not to Angular
    await userEvent.keyboard('{Tab}{ArrowLeft}');

    // then
    await expect.element(option('dark')).toBeChecked();
    await expect.poll(shownAppearance).toBe('dark');
  });
});
