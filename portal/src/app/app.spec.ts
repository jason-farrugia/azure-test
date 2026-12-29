import { By } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { vi } from 'vitest';
import { Login } from './login';
import { Dashboard } from './dashboard';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { API_ORIGIN } from './api-origin';
import { loginResponse } from './login.fixture';

let harness: RouterTestingHarness;
let http: HttpTestingController;
let router: Router;
const origin = 'https://api.example.test';
beforeEach(async () => {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_ORIGIN, useValue: origin },
    ],
  });
  http = TestBed.inject(HttpTestingController);
  router = TestBed.inject(Router);
  harness = await RouterTestingHarness.create();
});
afterEach(() => {
  sessionStorage.clear();
  http.verify();
});
function form() {
  return harness.routeNativeElement!.querySelector('form')!;
}
function submit() {
  for (const input of form().querySelectorAll('input')) {
    input.value = 'sample';
    input.dispatchEvent(new Event('input'));
  }
  form().dispatchEvent(new Event('submit'));
  harness.detectChanges();
}
it('shows the login form on fresh entry and blocks overlapping submissions', async () => {
  await harness.navigateByUrl('/');
  expect(router.url).toBe('/login');
  expect(form().querySelector('input[autocomplete=username]')).toBeTruthy();
  expect(form().querySelector('input[type=password]')).toBeTruthy();
  submit();
  submit();
  expect(form().querySelector('button')!.disabled).toBe(true);
  http.expectOne(`${origin}/login`).flush(null);
});

it.each([null, loginResponse(1).accessToken])(
  'redirects direct dashboard entry before activation %#',
  async (token) => {
    if (token) sessionStorage.setItem('acuity.jwt', token);
    const activated: unknown[] = [];
    harness.fixture.debugElement
      .query(By.directive(RouterOutlet))
      .injector.get(RouterOutlet)
      .activateEvents.subscribe((component: unknown) => activated.push(component));
    await harness.navigateByUrl('/dashboard', Login);
    expect(router.url).toBe('/login');
    expect(activated.some((c) => c instanceof Dashboard)).toBe(false);
  },
);

it('opens an empty view for a member and leaves it at expiry', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  try {
    sessionStorage.setItem(
      'acuity.jwt',
      loginResponse(Date.now() / 1000 + 10, 'member').accessToken,
    );
    await harness.navigateByUrl('/dashboard', Dashboard);
    expect(harness.routeNativeElement!.childElementCount).toBe(0);
    expect(harness.routeNativeElement!.textContent).toBe('');
    await vi.advanceTimersByTimeAsync(10000);
    expect(router.url).toBe('/login');
  } finally {
    vi.useRealTimers();
  }
});

it('keeps a rejected login on the form and accepts a successful retry', async () => {
  await harness.navigateByUrl('/');
  submit();
  http.expectOne(`${origin}/login`).flush(null, { status: 403, statusText: 'Forbidden' });
  harness.detectChanges();
  expect(form().textContent).toContain('Invalid username or password');
  expect(form().querySelector('button')!.disabled).toBe(false);
  const original = form();
  await harness.navigateByUrl('/dashboard', Login);
  expect(form()).toBe(original);
  submit();
  expect(form().querySelector('[role=alert]')).toBeNull();
  http.expectOne(`${origin}/login`).flush(loginResponse());
  await harness.fixture.whenStable();
  expect(router.url).toBe('/dashboard');
  expect(harness.routeNativeElement!.textContent).toBe('');
});

it.each(['network', 'server', 'invalid'])(
  'allows retry but denies access after %s failure',
  async (kind) => {
    await harness.navigateByUrl('/');
    submit();
    const request = http.expectOne(`${origin}/login`);
    if (kind === 'network') request.error(new ProgressEvent('error'));
    else if (kind === 'server') request.flush(null, { status: 500, statusText: 'Failure' });
    else request.flush({ accessToken: 'broken' });
    harness.detectChanges();
    expect(router.url).toBe('/login');
    expect(form().textContent).toContain('Sign-in failed');
    expect(form().querySelector('button')!.disabled).toBe(false);
    await harness.navigateByUrl('/dashboard', Login);
  },
);
