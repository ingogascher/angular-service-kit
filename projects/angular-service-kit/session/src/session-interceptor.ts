import type { HttpInterceptorFn } from '@angular/common/http';

/** Notices in the answers to requests for data that the session has ended or the password must be changed. */
export const sessionInterceptor: HttpInterceptorFn = () => {
  throw new Error('not implemented');
};
