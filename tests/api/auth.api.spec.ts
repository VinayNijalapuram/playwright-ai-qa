import {
  authFailureSchema,
  authSuccessSchema,
  bookerAdmin,
  parseWith,
} from '../../src/api/schemas';
import { expect, test } from '../../src/fixtures/api';

test.describe('Booking auth', () => {
  test('returns a token for the demo admin', { tag: '@smoke' }, async ({ booker }) => {
    const response = await booker.authenticate(bookerAdmin);
    expect(response.status()).toBe(200);
    const body = parseWith(authSuccessSchema, await response.json(), 'auth token');
    expect(body.token.length).toBeGreaterThan(0);
  });

  test('returns 200 and a reason for a wrong password', async ({ booker }) => {
    // The live contract is not 401. The body says why, and it must not look like a token.
    const response = await booker.authenticate({
      username: bookerAdmin.username,
      password: 'not-the-password',
    });
    expect(response.status()).toBe(200);
    const body: unknown = await response.json();
    expect(authSuccessSchema.safeParse(body).success).toBe(false);
    const failure = parseWith(authFailureSchema, body, 'bad credentials');
    expect(failure.reason).toBe('Bad credentials');
  });

  test('returns 200 and a reason when the password is missing', async ({ booker }) => {
    const response = await booker.authenticate({ username: bookerAdmin.username });
    expect(response.status()).toBe(200);
    const failure = parseWith(authFailureSchema, await response.json(), 'missing password');
    expect(failure.reason).toBe('Bad credentials');
  });
});
