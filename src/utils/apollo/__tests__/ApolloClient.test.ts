import { ApolloClient, ApolloLink, execute, gql } from '@apollo/client';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import client, { afterware, middleware, readSession } from '@/utils/apollo/ApolloClient';
import { useCartStore } from '@/stores/cartStore';

const SESSION_KEY = 'woo-session:v1';
const CART_KEY = 'woocommerce-cart:v1';
const DAY = 24 * 60 * 60 * 1000;
const QUERY = gql`
  query Test {
    ok
  }
`;

/** Runs the middleware + afterware against a fake backend that returns `responseHeaders`. */
const run = (responseHeaders: Record<string, string> = {}) => {
  let sentHeaders: Record<string, string> = {};
  const backend = new ApolloLink((operation) => {
    sentHeaders = operation.getContext().headers;
    operation.setContext({ response: { headers: new Headers(responseHeaders) } });
    return of({ data: { ok: true } });
  });

  return new Promise<{ sentHeaders: Record<string, string>; data: unknown }>(
    (resolve, reject) => {
      execute(middleware.concat(afterware.concat(backend)), { query: QUERY }, { client }).subscribe({
        next: ({ data }) => resolve({ sentHeaders, data }),
        error: reject,
      });
    },
  );
};

const storeSession = (token: string, ageMs: number) =>
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token, createdTime: Date.now() - ageMs }),
  );

describe('Apollo session middleware', () => {
  it('sends no session header without a stored session', async () => {
    const { sentHeaders, data } = await run();
    expect(sentHeaders).toEqual({});
    expect(data).toEqual({ ok: true });
  });

  it('sends a stored session that is less than 7 days old', async () => {
    storeSession('abc', 6 * DAY);
    const { sentHeaders } = await run();
    expect(sentHeaders).toEqual({ 'woocommerce-session': 'Session abc' });
  });

  it('drops a session older than 7 days and resets the cart', async () => {
    storeSession('old', 8 * DAY);
    useCartStore.setState({
      cart: { products: [], totalProductsCount: 1, totalProductsPrice: 1 },
    });
    const { sentHeaders } = await run();

    expect(sentHeaders).toEqual({});
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(localStorage.getItem(CART_KEY)).toBe('{}');
    expect(useCartStore.getState().cart).toBeNull();
  });

  it('ignores stored session data without a token', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ createdTime: Date.now() }));
    const { sentHeaders } = await run();
    expect(sentHeaders).toEqual({});
  });

  it.each([
    ['corrupt JSON', '{"token":"abc"'],
    ['null', 'null'],
    ['a plain string', '"abc"'],
    ['a non-string token', JSON.stringify({ token: 5, createdTime: Date.now() })],
    ['a missing time', JSON.stringify({ token: 'abc' })],
  ])('treats %s as no session, keeps requests working and stores a fresh one', async (_case, raw) => {
    localStorage.setItem(SESSION_KEY, raw);

    const { sentHeaders, data } = await run({ 'woocommerce-session': 'fresh' });

    expect(sentHeaders).toEqual({});
    expect(data).toEqual({ ok: true });
    expect(readSession(localStorage.getItem(SESSION_KEY))?.token).toBe('fresh');
  });
});

describe('readSession', () => {
  it('returns a valid stored session', () => {
    expect(readSession(JSON.stringify({ token: 'abc', createdTime: 1 }))).toEqual({
      token: 'abc',
      createdTime: 1,
    });
  });

  it('returns null when nothing is stored', () => {
    expect(readSession(null)).toBeNull();
  });
});

describe('Apollo session afterware', () => {
  it('stores a new session token from the response', async () => {
    await run({ 'woocommerce-session': 'new-token' });

    const stored = JSON.parse(localStorage.getItem(SESSION_KEY) ?? '{}');
    expect(stored.token).toBe('new-token');
    expect(stored.createdTime).toBeTypeOf('number');
  });

  it('keeps the existing session when the server returns the same token', async () => {
    storeSession('existing', DAY);
    const before = localStorage.getItem(SESSION_KEY);
    await run({ 'woocommerce-session': 'existing' });
    expect(localStorage.getItem(SESSION_KEY)).toBe(before);
  });

  it('replaces the stored session when the server issues a different token', async () => {
    storeSession('existing', DAY);
    await run({ 'woocommerce-session': 'other-token' });
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY) ?? '{}');
    expect(stored.token).toBe('other-token');
    expect(Date.now() - stored.createdTime).toBeLessThan(DAY);
  });

  it('stores the new token after an expired session was dropped', async () => {
    storeSession('old', 8 * DAY);
    await run({ 'woocommerce-session': 'fresh' });
    expect(JSON.parse(localStorage.getItem(SESSION_KEY) ?? '{}').token).toBe('fresh');
  });

  it('stores the token when the stored session data has none', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ createdTime: Date.now() }));
    await run({ 'woocommerce-session': 'fresh' });
    expect(JSON.parse(localStorage.getItem(SESSION_KEY) ?? '{}').token).toBe('fresh');
  });

  it('removes the session when the backend destroys it', async () => {
    storeSession('existing', DAY);
    await run({ 'woocommerce-session': 'false' });
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('does nothing when the response has no session header', async () => {
    await run();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});

describe('Apollo client', () => {
  it('exports a configured client', () => {
    expect(client).toBeInstanceOf(ApolloClient);
  });
});
