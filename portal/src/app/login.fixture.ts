function encode(value: unknown): string {
  return btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

// #1 user-authentication contract: HTTP 200 JSON with only accessToken.
export function loginResponse(exp: unknown = Date.now() / 1000 + 900, role = 'admin') {
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({ username: role, role, exp });
  return { accessToken: `${header}.${payload}.${encode('synthetic signature')}` };
}
