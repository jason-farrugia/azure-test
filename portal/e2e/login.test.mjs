import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { chromium } from 'playwright';

const origin = process.env.PORTAL_ORIGIN;
assert.ok(origin && new URL(origin).origin === origin, 'Set PORTAL_ORIGIN (no trailing slash)');

async function openPortal(t) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(10000);
  await page.goto('/');
  await page.waitForURL('/login');
  await page.getByLabel('Username').waitFor();
  await page.getByLabel('Password').waitFor();
  return page;
}

async function denied(page) {
  await page.goto('/dashboard');
  await page.waitForURL('/login');
  await page.getByRole('button', { name: 'Sign in' }).waitFor();
  assert.ok(await page.evaluate(() => sessionStorage.getItem('acuity.jwt') === null));
}

async function submit(page, username, password) {
  await page.getByLabel('Username').fill(username);
  await page
    .getByLabel('Password')
    .fill(password)
    .catch(() => {
      throw new Error('Could not fill password');
    });
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function login(page, username, password, status) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url() === `${origin}/login` && r.request().method() === 'POST'),
    submit(page, username, password),
  ]);
  const request = response.request();
  assert.ok(!request.redirectedFrom());
  assert.match(request.headers()['content-type'], /^application\/json\b/i);
  assert.ok(!request.headers().authorization);
  // Compare without printing credentials in assertion diffs.
  assert.ok(isDeepStrictEqual(request.postDataJSON(), { username, password }));
  assert.equal(response.status(), status);
  return response;
}

test('direct access is denied; both 403 cases allow retry with the seeded administrator', async (t) => {
  const password = process.env.ACUITY_TEST_ADMIN_PASSWORD;
  assert.ok(password, 'Set ACUITY_TEST_ADMIN_PASSWORD for the disposable API');
  const page = await openPortal(t);
  await denied(page);
  for (const username of [crypto.randomUUID(), 'admin']) {
    await login(page, username, crypto.randomUUID(), 403);
    assert.match(await page.getByRole('alert').innerText(), /invalid username or password/i);
    assert.equal(page.url(), `${origin}/login`);
    assert.ok(await page.getByRole('button', { name: 'Sign in' }).isEnabled());
    assert.ok(await page.evaluate(() => !sessionStorage.getItem('acuity.jwt')));
    if (username !== 'admin') await denied(page);
  }

  const response = await login(page, 'admin', password, 200);
  const { accessToken } = await response.json();
  assert.ok(typeof accessToken === 'string' && accessToken.split('.').length === 3);
  await page.waitForURL('/dashboard');
  await page.reload();
  await page.locator('router-outlet + *').waitFor({ state: 'attached' });
  assert.equal(page.url(), `${origin}/dashboard`);
  assert.equal(await page.locator('app-root').innerText(), '');
  assert.ok(
    await page.evaluate((jwt) => sessionStorage.getItem('acuity.jwt') === jwt, accessToken),
  );

  const { exp } = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url'));
  assert.ok(Number.isFinite(exp));
  await page.clock.setFixedTime(new Date(exp * 1000 + 1000));
  await denied(page);
});

for (const failure of ['network error', 'missing JWT', 'malformed JWT']) {
  test(`${failure} leaves the dashboard protected`, async (t) => {
    const page = await openPortal(t);
    await page.route(
      '/login',
      (route) => {
        if (failure === 'network error') return route.abort();
        return route.fulfill({ json: failure === 'missing JWT' ? {} : { accessToken: 'broken' } });
      },
      { times: 1 },
    );
    await submit(page, 'admin', crypto.randomUUID());
    assert.match(await page.getByRole('alert').innerText(), /sign-in failed/i);
    assert.equal(page.url(), `${origin}/login`);
    await denied(page);
  });
}
