import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService, SessionExpiredError } from './auth.service';

/** Anonymous endpoints: no token, and a 401 from them is an answer rather than an expired session. */
const ANONYMOUS = new Set(
  [
    'login',
    'register',
    'registration',
    'refresh',
    'logout',
    'forgot-password',
    'reset-password',
    'confirm-email',
    'resend-confirmation',
  ].map((path) => `${environment.apiUrl}/auth/${path}`),
);

const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${environment.apiUrl}/`) || ANONYMOUS.has(req.url)) return next(req);

  const auth = inject(AuthService);

  const refreshThenSend = () =>
    from(auth.refresh()).pipe(
      catchError((error: unknown) => {
        if (error instanceof SessionExpiredError) auth.expireSession();
        return throwError(() => error);
      }),
      switchMap((fresh) => next(withToken(req, fresh))),
    );

  const token = auth.token();
  if (!token) return refreshThenSend();

  return next(withToken(req, token)).pipe(
    catchError((error: unknown) =>
      // rejected before its deadline (e.g. the signing key changed): refresh once and retry
      error instanceof HttpErrorResponse && error.status === 401
        ? refreshThenSend()
        : throwError(() => error),
    ),
  );
};
