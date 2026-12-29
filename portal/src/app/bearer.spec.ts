import { HttpClient, HttpContext } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_ORIGIN } from './api-origin';
import { appConfig } from './app.config';
import { Authentication } from './authentication';
import { AUTHENTICATED } from './bearer';
import { loginResponse } from './login.fixture';

const origin = 'https://api.example.test';
let http: HttpTestingController;
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_ORIGIN, useValue: origin },
    ],
  });
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => {
  sessionStorage.clear();
  http.verify();
});
function authorization(url: string, marked = true) {
  const context = new HttpContext().set(AUTHENTICATED, marked);
  TestBed.inject(HttpClient).get(url, { context }).subscribe();
  const request = http.expectOne(url);
  request.flush(null);
  return request.request.headers.get('Authorization');
}
it('uses the returned bearer only for marked, non-login API requests', () => {
  TestBed.inject(Authentication).login('sample', 'example').subscribe();
  const login = http.expectOne(`${origin}/login`);
  expect(login.request.headers.has('Authorization')).toBe(false);
  const response = loginResponse();
  login.flush(response);
  expect(authorization(`${origin}/data`)).toBe(`Bearer ${response.accessToken}`);
  expect(authorization(`${origin}/data`, false)).toBeNull();
  expect(authorization(`${origin}/login`)).toBeNull();
});

it.each([
  'https://other.test/path',
  `${origin}.other.test/path`,
  `${origin}:8443/path`,
  'http://api.example.test/path',
  'https://[invalid',
  '//other.test/path',
  `blob:${origin}/id`,
])('never attaches credentials to %s', (url) => {
  sessionStorage.setItem('acuity.jwt', loginResponse().accessToken);
  expect(authorization(url)).toBeNull();
});

it('omits authorization without a current session', () => {
  expect(authorization(`${origin}/data`)).toBeNull();
  sessionStorage.setItem('acuity.jwt', loginResponse(1).accessToken);
  expect(authorization(`${origin}/data`)).toBeNull();
});
