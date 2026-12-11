import type { Page, Route } from '@playwright/test';

/**
 * Mocks Algolia search for requests made by the browser.
 *
 * The Algolia lite client sends `POST https://<app-id>-dsn.algolia.net/1/indexes/*\/queries`
 * (and falls back to `*.algolianet.com`) with a `text/plain` JSON body, so no CORS
 * preflight is needed; the response only has to allow the page's origin.
 */

const ORIGIN = 'http://localhost:3000';

/** Hosts the Algolia client uses: the DSN host first, then the fallbacks. */
const ALGOLIA_HOSTS = [
  /^https:\/\/[^/]+\.algolia\.net\//,
  /^https:\/\/[^/]+\.algolianet\.com\//,
];

/** A search hit in the shape the WooCommerce Algolia index uses (see SearchResults). */
export interface MockHit {
  product_name: string;
  slug: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  short_description: string;
  product_image: string;
}

export interface MockAlgoliaOptions {
  /** Hits that can be found. A query matches hits whose name contains it. Defaults to none. */
  hits?: MockHit[];
  /** Answer every search with this HTTP status and Algolia error message instead. */
  error?: { status: number; message: string };
}

export interface MockAlgolia {
  /** Every query string the page searched for, in order (includes the initial empty one). */
  queries: string[];
  /** Index names the page searched in. */
  indexNames: string[];
}

interface AlgoliaRequestBody {
  requests?: { indexName?: string; params?: string; query?: string }[];
}

const queryOf = (request: { params?: string; query?: string }) =>
  request.query ?? new URLSearchParams(request.params ?? '').get('query') ?? '';

/** Mock Algolia for this page. Registering it again overrides the earlier mock. */
export const mockAlgolia = async (
  page: Page,
  { hits = [], error }: MockAlgoliaOptions = {},
): Promise<MockAlgolia> => {
  const state: MockAlgolia = { queries: [], indexNames: [] };
  const headers = {
    'access-control-allow-origin': ORIGIN,
    'content-type': 'application/json; charset=utf-8',
  };

  const handler = async (route: Route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          ...headers,
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'GET, POST',
        },
      });
      return;
    }

    const body = (route.request().postDataJSON() ?? {}) as AlgoliaRequestBody;
    const requests = body.requests ?? [];
    for (const request of requests) {
      state.queries.push(queryOf(request));
      state.indexNames.push(request.indexName ?? '');
    }

    if (error) {
      await route.fulfill({
        status: error.status,
        headers,
        body: JSON.stringify({ message: error.message, status: error.status }),
      });
      return;
    }

    const results = requests.map((request) => {
      const query = queryOf(request);
      const found = hits
        .filter((hit) =>
          hit.product_name.toLowerCase().includes(query.toLowerCase()),
        )
        .map((hit, index) => ({ ...hit, objectID: `${hit.slug}-${index}` }));
      return {
        hits: found,
        nbHits: found.length,
        page: 0,
        nbPages: found.length ? 1 : 0,
        hitsPerPage: 20,
        exhaustiveNbHits: true,
        processingTimeMS: 1,
        query,
        params: request.params ?? '',
        index: request.indexName ?? '',
      };
    });

    await route.fulfill({
      status: 200,
      headers,
      body: JSON.stringify({ results }),
    });
  };

  for (const host of ALGOLIA_HOSTS) {
    await page.route(host, handler);
  }
  return state;
};
