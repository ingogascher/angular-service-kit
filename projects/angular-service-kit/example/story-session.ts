import { LocationStrategy } from '@angular/common';
import { MockLocationStrategy } from '@angular/common/testing';
import { type ApplicationConfig, signal } from '@angular/core';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { type Person, SessionStore } from 'angular-service-kit/session';

const ADMIN: Person = {
  id: '5b0f3c52-8f0e-4c43-9f0a-6d1c2b7e4a03',
  name: 'A.person-with-the-longest-name.that-still-fits-into-64-characters',
  role: 'admin',
  mustChangePassword: false,
};

/**
 * What an entry of the catalogue gets instead of a server: an admin with a long name, for whom nothing works,
 * on the start page of the app.
 */
export function storySession({ ended = false } = {}): ApplicationConfig {
  return {
    providers: [
      provideRouter([{ path: '**', children: [] }]),
      { provide: LocationStrategy, useClass: MockLocationStrategy },
      // The check of the contrast would otherwise meet a dialog or a message that is still half transparent.
      { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      {
        provide: SessionStore,
        useValue: {
          person: signal(ADMIN),
          ended: signal(ended),
          signIn: () => Promise.resolve({ kind: 'rejected' }),
          signOut: () => Promise.resolve(false),
          changePassword: () => Promise.resolve({ kind: 'rule', rule: 'too_short' }),
        } satisfies Pick<
          SessionStore,
          'person' | 'ended' | 'signIn' | 'signOut' | 'changePassword'
        >,
      },
    ],
  };
}
