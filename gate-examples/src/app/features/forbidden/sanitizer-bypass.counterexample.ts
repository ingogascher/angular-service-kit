import { inject } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';

export function trust(html: string): SafeHtml {
  return inject(DomSanitizer).bypassSecurityTrustHtml(html);
}
