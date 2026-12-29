import { Router } from '@angular/router';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Authentication } from './authentication';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <main>
      <h1>AcuityClubAccounting</h1>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label>Username<input formControlName="username" autocomplete="username" required /></label>
        <label
          >Password<input
            formControlName="password"
            type="password"
            autocomplete="current-password"
            required
        /></label>
        @if (error()) {
          <p role="alert">{{ error() }}</p>
        }
        <button type="submit" [disabled]="pending() || form.invalid">Sign in</button>
      </form>
    </main>
  `,
  styles: `
    main {
      font: 1rem system-ui;
      margin: 12vh auto;
      max-width: 22rem;
      padding: 1rem;
      color: #183451;
    }
    h1 {
      font-size: 1.45rem;
    }
    form,
    label {
      display: grid;
      gap: 0.4rem;
    }
    form {
      gap: 1rem;
    }
    input,
    button {
      font: inherit;
      padding: 0.65rem;
      border: 1px solid #698194;
      border-radius: 0.3rem;
    }
    button {
      background: #174b82;
      color: white;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.6;
      cursor: default;
    }
    p {
      color: #a51d25;
      margin: 0;
    }
  `,
})
export class Login {
  private readonly router = inject(Router);
  private readonly auth = inject(Authentication);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly pending = signal(false);
  protected readonly error = signal('');

  protected submit() {
    if (this.pending() || this.form.invalid) return;
    this.pending.set(true);
    this.error.set('');
    const { username, password } = this.form.getRawValue();
    this.auth
      .login(username, password)
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe({
        next: () => this.router.navigateByUrl('/dashboard'),
        error: (err) =>
          this.error.set(
            err.status === 403
              ? 'Invalid username or password.'
              : 'Sign-in failed. Please try again.',
          ),
      });
  }
}
