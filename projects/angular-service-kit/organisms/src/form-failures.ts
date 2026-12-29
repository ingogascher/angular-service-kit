import { computed, type Signal, signal } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import type { SignInFailure } from 'angular-service-kit/session';

export const NOT_ONLY_SPACES = /\S/;

/** The texts for what goes wrong with a whole form. */
export interface FailureLabels {
  /** Name or password is wrong. */
  readonly rejected: string;
  /** Too many attempts; the next one is possible after these seconds. */
  readonly wait: (seconds: number) => string;
  /** It does not work at the moment. */
  readonly failed: string;
}

/** What went wrong with the last attempt to send a form, as far as no field is to blame. */
export class FormFailure {
  private readonly failure = signal<SignInFailure | 'trying-again' | undefined>(undefined);

  /** Empty during the next attempt: the message keeps its place, and the same one is read again. */
  readonly text = computed(() => {
    const failure = this.failure();
    if (failure === undefined) {
      return undefined;
    }
    if (failure === 'trying-again') {
      return '';
    }
    const labels = this.labels();
    return failure.kind === 'wait' ? labels.wait(failure.seconds) : labels[failure.kind];
  });

  constructor(private readonly labels: Signal<FailureLabels>) {}

  show(failure: SignInFailure | undefined): void {
    this.failure.set(failure);
  }

  /** The next attempt starts. */
  tryAgain(): void {
    this.failure.update((failure) => failure && 'trying-again');
  }
}

/** Takes the person to the first field that needs another value. */
export function focusFirstError(fields: FieldTree<unknown>): void {
  fields().errorSummary()[0]?.fieldTree().focusBoundControl();
}

/** The answer of a form to a value the server refuses; takes the person to its field. */
export function hintAt(fieldTree: FieldTree<string>, message: string) {
  fieldTree().focusBoundControl();
  return { kind: 'refused', fieldTree, message };
}
