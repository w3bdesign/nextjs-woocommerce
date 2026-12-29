import { liteClient } from 'algoliasearch/lite';

const algoliaClient = liteClient(
  process.env.NEXT_PUBLIC_ALGOLIA_APP_ID ?? 'changeme',
  process.env.NEXT_PUBLIC_ALGOLIA_PUBLIC_API_KEY ?? 'changeme',
);

type SearchParams = Parameters<typeof algoliaClient.search>[0];
type SearchResult = ReturnType<typeof algoliaClient.search>;

/** The part of an InstantSearch request that holds the search text. */
interface IRequestWithQuery {
  query?: string;
  params?: { query?: string } | string;
}

const hasQuery = ({ query, params }: IRequestWithQuery) =>
  Boolean(query || (typeof params === 'object' && params.query));

/**
 * Algolia client shared by the desktop and mobile search boxes.
 *
 * InstantSearch searches as soon as it mounts, with an empty query. Results are only
 * shown once the shopper types, so empty searches are answered here without a request.
 */
export const searchClient = {
  ...algoliaClient,
  search(searchParams: SearchParams, ...rest: unknown[]): SearchResult {
    const requests = (
      Array.isArray(searchParams) ? searchParams : searchParams.requests
    ) as IRequestWithQuery[];

    if (requests.some(hasQuery)) {
      return algoliaClient.search(searchParams, ...(rest as []));
    }

    return Promise.resolve({
      results: requests.map(() => ({
        hits: [],
        nbHits: 0,
        nbPages: 0,
        page: 0,
        hitsPerPage: 0,
        processingTimeMS: 0,
        exhaustiveNbHits: true,
        query: '',
        params: '',
      })),
    }) as SearchResult;
  },
};
