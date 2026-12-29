import { HttpClient } from '@angular/common/http';
import { API_ORIGIN } from './api-origin';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { Subject, defer, map } from 'rxjs';

const storageKey = 'acuity.jwt';

function decode(segment: string) {
  const bytes = atob(segment.replaceAll('-', '+').replaceAll('_', '/'));
  return JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
    ),
  );
}

function expiration(token: string): number {
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => !/^[\w-]+$/.test(p) || p.length % 4 === 1)) return 0;
  try {
    // The API validates signatures; the portal checks structure and freshness only.
    if (decode(parts[0]).alg !== 'HS256') return 0;
    const exp = decode(parts[1]).exp;
    return Number.isFinite(exp) && Number.isFinite(exp * 1000) ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

@Injectable({ providedIn: 'root' })
export class Authentication {
  private readonly http = inject(HttpClient);
  private readonly origin = inject(API_ORIGIN);

  login(username: string, password: string) {
    return defer(() => {
      this.clear();
      return this.http.post<{ accessToken?: unknown }>(`${this.origin}/login`, {
        username,
        password,
      });
    }).pipe(
      map((response) => {
        const token = response?.accessToken;
        if (typeof token !== 'string' || expiration(token) <= Date.now()) {
          throw new Error('Invalid login response');
        }
        sessionStorage.setItem(storageKey, token);
        if (!this.currentToken()) throw new Error('Expired session');
      }),
    );
  }
  private timer?: ReturnType<typeof setTimeout>;
  private scheduledToken: string | null = null;
  private readonly expiry = new Subject<void>();
  readonly expired = this.expiry.asObservable();

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    this.currentToken();
  }

  currentToken(): string | null {
    const token = sessionStorage.getItem(storageKey);
    const remaining = token ? expiration(token) - Date.now() : 0;
    if (!token || remaining <= 0) {
      const wasActive = this.scheduledToken !== null;
      this.clear();
      if (wasActive) this.expiry.next();
      return null;
    }
    if (token !== this.scheduledToken) {
      clearTimeout(this.timer);
      this.scheduledToken = token;
      this.timer = setTimeout(
        () => {
          this.scheduledToken = null;
          if (!this.currentToken()) this.expiry.next();
        },
        Math.min(Math.ceil(remaining), 2147483647),
      );
    }
    return token;
  }

  private clear() {
    clearTimeout(this.timer);
    this.scheduledToken = null;
    sessionStorage.removeItem(storageKey);
  }
}
