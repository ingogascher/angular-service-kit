import { DestroyRef, DOCUMENT, inject, Service } from '@angular/core';

const CHANNEL = 'angular-service-kit/session';
const SIGNED_OUT = 'signed-out';

/**
 * Tells the other windows of the app what the server cannot: that the session was ended on purpose. The message says
 * nothing about the person. A browser without channels only leaves out the message.
 */
@Service()
export class OtherWindows {
  private readonly channel = openChannel(inject(DOCUMENT).defaultView);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }

  tellSignedOut(): void {
    this.channel?.postMessage(SIGNED_OUT);
  }

  onSignedOut(follow: () => void): void {
    this.channel?.addEventListener('message', ({ data }: MessageEvent<unknown>) => {
      if (data === SIGNED_OUT) {
        follow();
      }
    });
  }
}

function openChannel(window: (Window & typeof globalThis) | null): BroadcastChannel | undefined {
  return window !== null && 'BroadcastChannel' in window
    ? new window.BroadcastChannel(CHANNEL)
    : undefined;
}
