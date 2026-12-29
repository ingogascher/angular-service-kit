import { APP_BASE_HREF, Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogEntry } from './dialog-entry';

describe('Entry of a dialog in the history', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: APP_BASE_HREF, useValue: '/' }] });
  });

  it.each([
    {
      what: 'the page below the dialog starts there, back to its own entry',
      then: '/accounts',
      backs: 1,
    },
    { what: 'the start page starts there, it stays', then: '/', backs: 0 },
  ])('015 TC-006: after a new login $what', ({ then, backs }) => {
    // given
    const location = TestBed.inject(Location);
    const entry = TestBed.inject(DialogEntry);
    location.go('/accounts');
    entry.add();
    location.replaceState(then);
    const back = vi.spyOn(location, 'back').mockReturnValue(undefined);

    // when
    entry.tidyUp();

    // then
    expect(back).toHaveBeenCalledTimes(backs);
  });
});
