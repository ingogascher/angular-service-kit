/** Where the configuration of an app lies and where its theme file belongs. */
export interface ThemeFiles {
  readonly config: string;
  readonly theme: string;
}

/** Writes the theme file; a wrong configuration throws before the present file is touched. */
export function writeTheme(files: ThemeFiles): Promise<void> {
  throw new Error(`not implemented: ${files.theme}`);
}

/** Whether the theme file is exactly what its configuration generates. */
export function isThemeCurrent(files: ThemeFiles): Promise<boolean> {
  throw new Error(`not implemented: ${files.theme}`);
}
