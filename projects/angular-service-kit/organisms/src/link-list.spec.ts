import { inputBinding } from '@angular/core';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { NAVIGATION, OPERATIONS, OVERVIEW } from '../../example/example-texts';
import { LinkList } from './link-list';

describe('LinkList', () => {
  it('073: its links could not be loaded, plain ones lead to the same places', async () => {
    // given
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(LinkList, {
      bindings: [
        inputBinding('links', () => [OVERVIEW, OPERATIONS]),
        inputBinding('labels', () => NAVIGATION.labels),
      ],
    });
    const [links] = await fixture.getDeferBlocks();

    // when
    await links?.render(DeferBlockState.Error);

    // then
    const shown = page.getByRole('link').elements();
    expect(shown.map((link) => link.getAttribute('href'))).toEqual([
      OVERVIEW.address,
      OPERATIONS.address,
    ]);
    expect(shown.map((link) => link.getAttribute('target'))).toEqual([null, '_blank']);
    await expect
      .element(page.getByRole('link', { name: `Operations, ${NAVIGATION.labels.newTab}` }))
      .toBeVisible();
  });
});
