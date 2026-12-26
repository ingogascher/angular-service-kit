import { debounced, signal } from '@angular/core';

const WAIT_MS = 300;

export const query = debounced(signal(''), WAIT_MS);
