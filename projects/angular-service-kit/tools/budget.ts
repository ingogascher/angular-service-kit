// The JavaScript a built app loads at its start, compressed as a web server sends it. The budgets of Angular itself
// count uncompressed sizes.

/** A script the page of the app loads at its start. */
export interface InitialScript {
  readonly name: string;
  readonly bytes: number;
}

/** Every script the page in this folder names. */
export function initialScripts(_folder: string): InitialScript[] {
  throw new Error('not implemented');
}
