/*eslint complexity: ["error", 8]*/

import {
  ApolloClient,
  InMemoryCache,
  ApolloLink,
  HttpLink,
} from '@apollo/client';
import { map } from 'rxjs';

import { useCartStore } from '@/stores/cartStore';

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

// Versioned localStorage keys to prevent crashes on schema changes
const WOOCOMMERCE_CART_KEY = 'woocommerce-cart:v1';
const WOO_SESSION_KEY = 'woo-session:v1';

interface SessionData {
  token: string;
  createdTime: number;
}

/**
 * The stored WooCommerce session, or null when there is none or it is unusable:
 * corrupt JSON, `null`, or an object without a string token and numeric time.
 * Never throws, so a broken value cannot break every GraphQL request; the next
 * response then stores a fresh session.
 */
export const readSession = (raw: string | null): SessionData | null => {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const { token, createdTime } = (value ?? {}) as Partial<SessionData>;
  return typeof token === 'string' && token && typeof createdTime === 'number'
    ? { token, createdTime }
    : null;
};

/**
 * Middleware operation
 * If we have a session token in localStorage, add it to the GraphQL request as a Session header.
 */
export const middleware = new ApolloLink((operation, forward) => {
  /**
   * If session data exist in local storage, set value as session header.
   * Here we also delete the session if it is older than 7 days
   */
  // Cache the localStorage read to avoid multiple accesses across middleware and afterware
  const cachedWooSession =
    globalThis.window === undefined ? null : localStorage.getItem(WOO_SESSION_KEY);
  
  const sessionData = readSession(cachedWooSession);

  const headers: Record<string, string> = {};

  if (sessionData) {
    const { token, createdTime } = sessionData;

    // Check if the token is older than 7 days
    if (Date.now() - createdTime > SEVEN_DAYS) {
      // If it is, delete it
      localStorage.removeItem(WOO_SESSION_KEY);
      localStorage.setItem(WOOCOMMERCE_CART_KEY, JSON.stringify({}));
      // Also clear the persisted cart store, which the header badge reads
      useCartStore.getState().setCart(null);
    } else {
      // If it's not, use the token
      headers['woocommerce-session'] = `Session ${token}`;
    }
  }

  // Cookie-based authentication - no JWT tokens needed
  // Cookies are automatically included with credentials: 'include'

  operation.setContext({
    headers,
    // Pass the cached session to afterware to avoid re-reading localStorage
    cachedWooSession,
  });

  return forward(operation);
});

/**
 * Afterware operation.
 *
 * This catches the incoming session token and stores it in localStorage, for future GraphQL requests.
 */
export const afterware = new ApolloLink((operation, forward) =>
  forward(operation).pipe(map((response) => {
    /**
     * Check for session header and update session in local storage accordingly.
     */
    const context = operation.getContext();
    const {
      response: { headers },
      cachedWooSession,
    } = context;

    const session = headers.get('woocommerce-session');

    if (session && globalThis.window !== undefined) {
      // Use the cached value from middleware instead of re-reading localStorage
      if ('false' === session) {
        // Remove session data if session destroyed.
        localStorage.removeItem(WOO_SESSION_KEY);
        // Store the session if it is new or the server issued a different token.
      } else if (readSession(cachedWooSession)?.token !== session) {
        localStorage.setItem(
          WOO_SESSION_KEY,
          JSON.stringify({ token: session, createdTime: Date.now() }),
        );
      }
    }

    return response;
  })),
);

const isServerSide = globalThis.window === undefined;

/**
 * WooGraphQL's Cart has no `id`. `keyFields: []` makes it a singleton (`Cart:{}`),
 * so the cart returned by UPDATE_CART overwrites the cart GET_CART reads, and every
 * cart view updates without a refetch. `contents` is a plain connection object
 * without an id; `merge: false` replaces it with the incoming one.
 */
export const createCache = () =>
  new InMemoryCache({
    typePolicies: {
      Cart: {
        keyFields: [],
        fields: { contents: { merge: false } },
      },
    },
  });

// Apollo GraphQL client.
const client = new ApolloClient({
  ssrMode: isServerSide,
  link: middleware.concat(
    afterware.concat(
      new HttpLink({
        uri: process.env.NEXT_PUBLIC_GRAPHQL_URL,
        fetch,
        credentials: 'include', // Include cookies for authentication
      }),
    ),
  ),
  cache: createCache(),
});

export default client;

