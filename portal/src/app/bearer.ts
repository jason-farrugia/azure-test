import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { DOCUMENT, inject } from '@angular/core';
import { API_ORIGIN } from './api-origin';
import { Authentication } from './authentication';

export const AUTHENTICATED = new HttpContextToken(() => false);

export const bearer: HttpInterceptorFn = (request, next) => {
  if (!request.context.get(AUTHENTICATED)) return next(request);
  const url = URL.parse(request.url, inject(DOCUMENT).baseURI);
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.origin !== inject(API_ORIGIN) ||
    url.pathname === '/login'
  ) {
    return next(request);
  }
  const token = inject(Authentication).currentToken();
  return next(
    token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request,
  );
};
