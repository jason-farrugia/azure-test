import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_ORIGIN } from './api-origin';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Authentication } from './authentication';
import { loginResponse } from './login.fixture';

const origin = 'https://api.example.test';
beforeEach(() => {
  vi.useFakeTimers().setSystemTime(100000);
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_ORIGIN, useValue: origin },
    ],
  });
});
afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
});

describe('restored session', () => {
  it('restores on reload and replaces the expiry timer', () => {
    sessionStorage.setItem('acuity.jwt', loginResponse(101).accessToken);
    const auth = TestBed.inject(Authentication);
    const expired = vi.fn();
    auth.expired.subscribe(expired);
    expect(auth.currentToken()).toBe(loginResponse(101).accessToken);
    const replacement = loginResponse(102).accessToken;
    sessionStorage.setItem('acuity.jwt', replacement);
    expect(auth.currentToken()).toBe(replacement);
    vi.advanceTimersByTime(1999);
    expect(expired).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('acuity.jwt')).toBe(replacement);
    vi.advanceTimersByTime(1);
    expect(sessionStorage.length).toBe(0);
    expect(expired).toHaveBeenCalledOnce();
    expect(auth.currentToken()).toBeNull();
  });

  it.each(['', 'broken', loginResponse(100).accessToken, loginResponse('101').accessToken])(
    'removes invalid storage %#',
    (token) => {
      sessionStorage.setItem('acuity.jwt', token);
      expect(TestBed.inject(Authentication).currentToken()).toBeNull();
      expect(sessionStorage.length).toBe(0);
    },
  );
});

function submit() {
  const auth = TestBed.inject(Authentication);
  const error = vi.fn();
  auth.login('sample', 'example').subscribe({ error });
  const request = TestBed.inject(HttpTestingController).expectOne(`${origin}/login`);
  return { auth, request, error };
}

it('posts only the supplied credentials as JSON and retains the exact JWT', () => {
  const { auth, request } = submit();
  expect(request.request.method).toBe('POST');
  expect(request.request.detectContentTypeHeader()).toBe('application/json');
  expect(request.request.body).toEqual({ username: 'sample', password: 'example' });
  const response = loginResponse();
  request.flush(response);
  expect(auth.currentToken()).toBe(response.accessToken);
  expect(sessionStorage.getItem('acuity.jwt')).toBe(response.accessToken);
});

const [header, payload, signature] = loginResponse(101).accessToken.split('.');
it.each([
  403,
  500,
  'network',
  null,
  {},
  { token: 'wrong field' },
  { accessToken: '' },
  { accessToken: 42 },
  { accessToken: `eA.${payload}.${signature}` },
  { accessToken: `${header}.eA.${signature}` },
  { accessToken: `${header}.${payload}.` },
  { accessToken: `${header}.e30.${signature}` },
  loginResponse(99),
])('clears a prior session and rejects failure %#', (failure) => {
  submit().request.flush(loginResponse());
  const { auth, request, error } = submit();
  expect(auth.currentToken()).toBeNull();
  if (typeof failure === 'number') request.flush(null, { status: failure, statusText: 'Failure' });
  else if (failure === 'network') request.error(new ProgressEvent('error'));
  else request.flush(failure);
  expect(error).toHaveBeenCalledOnce();
  expect(auth.currentToken()).toBeNull();
  expect(sessionStorage.length).toBe(0);
});
