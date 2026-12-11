import type { Page } from '@playwright/test';

import { test, expect } from '@/tests/helpers/test';
import { mockAlgolia, type MockHit } from '@/tests/helpers/algolia';
import { TEST_PRODUCT } from '@/tests/helpers/testData';

/**
 * Product search (Algolia InstantSearch) in the desktop header and the mobile menu.
 *
 * Algolia is mocked in the browser (helpers/algolia.ts), so the specs do not need real
 * search keys. The product page a hit links to is real (server-rendered from WooCommerce).
 */

const HIT: MockHit = {
  product_name: TEST_PRODUCT.name,
  slug: TEST_PRODUCT.slug,
  regular_price: TEST_PRODUCT.price,
  sale_price: '',
  on_sale: false,
  short_description: 'En enkel testvare',
  // Must be a local path: next/image throws for hosts not in images.remotePatterns
  product_image: '/mock/fake-product-image.jpg',
};

const searchBox = (page: Page) =>
  page.getByPlaceholder('Søk etter produkter').filter({ visible: true });

const hitFor = (page: Page, name: string) =>
  page
    .locator('article.hit')
    .filter({ hasText: name })
    .filter({ visible: true });

test.describe('Søk', () => {
  test('finner et produkt og åpner produktsiden', async ({ page }) => {
    const algolia = await mockAlgolia(page, { hits: [HIT] });
    await page.goto('/');

    await searchBox(page).fill('Test');

    const hit = hitFor(page, TEST_PRODUCT.name);
    await expect(hit).toBeVisible();
    await expect(hit).toContainText('kr 699,00');
    await expect(hit).toContainText('En enkel testvare');
    expect(algolia.queries).toContain('Test');
    expect(new Set(algolia.indexNames).size).toBe(1);

    await hit.getByRole('link').click();
    await expect(page).toHaveURL(
      new RegExp(`/produkt/${TEST_PRODUCT.slug}$`, 'i'),
    );
    await expect(page.getByRole('button', { name: 'KJØP' })).toBeVisible();
  });

  test('viser ingen treff for et søk uten resultater', async ({ page }) => {
    const algolia = await mockAlgolia(page, { hits: [HIT] });
    await page.goto('/');

    await searchBox(page).fill('finnes ikke');

    await expect.poll(() => algolia.queries).toContain('finnes ikke');
    await expect(
      page.locator('article.hit').filter({ visible: true }),
    ).toHaveCount(0);
  });

  test('skjuler treffene når søketeksten slettes', async ({ page }) => {
    await mockAlgolia(page, { hits: [HIT] });
    await page.goto('/');

    await searchBox(page).fill('Test');
    await expect(hitFor(page, TEST_PRODUCT.name)).toBeVisible();

    await searchBox(page).fill('');
    await expect(
      page.locator('article.hit').filter({ visible: true }),
    ).toHaveCount(0);
  });

  test.describe('på mobil', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('finner et produkt i mobilsøket', async ({ page }) => {
      await mockAlgolia(page, { hits: [HIT] });
      await page.goto('/');

      await searchBox(page).fill('Test');

      const hit = hitFor(page, TEST_PRODUCT.name);
      await expect(hit).toBeVisible();
      await expect(hit).toContainText('kr 699,00');
    });
  });

  test.describe('når Algolia avviser nøkkelen', () => {
    // A wrong API key makes Algolia answer 403. The page does not handle it, so it
    // surfaces as an unhandled rejection, which the shared fixture fails every other test on.
    test.use({ allowedPageErrors: [/Invalid Application-ID or API key/] });

    test('blir oppdaget som en sidefeil', async ({ page }) => {
      await mockAlgolia(page, {
        error: { status: 403, message: 'Invalid Application-ID or API key' },
      });
      const pageError = page.waitForEvent('pageerror');

      await page.goto('/');

      expect((await pageError).message).toContain(
        'Invalid Application-ID or API key',
      );
    });
  });
});
