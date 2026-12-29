import { beforeEach, describe, expect, it, vi } from 'vitest';

import { searchClient } from '@/utils/algolia/searchClient';

const search = vi.hoisted(() => vi.fn());
vi.mock('algoliasearch/lite', () => ({ liteClient: () => ({ search }) }));

type SearchParams = Parameters<typeof searchClient.search>[0];
const params = (value: unknown) => value as SearchParams;

describe('searchClient', () => {
  beforeEach(() => {
    search.mockReset().mockResolvedValue({ results: ['from algolia'] });
  });

  it('answers empty searches without a request, one result per request', async () => {
    const { results } = await searchClient.search(
      params([
        { indexName: 'products', params: { query: '' } },
        { indexName: 'products' },
      ]),
    );

    expect(search).not.toHaveBeenCalled();
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ hits: [], nbHits: 0 });
  });

  it.each([
    ['InstantSearch requests', [{ indexName: 'products', params: { query: 'genser' } }]],
    ['the client request format', { requests: [{ indexName: 'products', query: 'genser' }] }],
  ])('sends %s with a search text to Algolia', async (_case, request) => {
    await expect(searchClient.search(params(request))).resolves.toEqual({
      results: ['from algolia'],
    });
    expect(search).toHaveBeenCalledWith(request);
  });
});
