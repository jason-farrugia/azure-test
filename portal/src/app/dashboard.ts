import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { Authentication } from './authentication';

export const requireSession: CanActivateFn = () =>
  !!inject(Authentication).currentToken() || inject(Router).parseUrl('/login');

@Component({ template: '' })
export class Dashboard {
  constructor() {
    const router = inject(Router);
    inject(Authentication)
      .expired.pipe(takeUntilDestroyed())
      .subscribe(() => router.navigateByUrl('/login'));
  }
}
