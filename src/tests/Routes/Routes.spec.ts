import { test, expect } from '@/tests/helpers/test';
import {
  TEST_CATEGORY,
  TEST_PRODUCT,
  categoryPath,
  productPath,
} from '@/tests/helpers/testData';

/**
 * Route smoke tests.
 * Guards the Pages Router → App Router migration: every public route must
 * keep responding with 200 and render its key content.
 */

const visibleProductLink = (page: import('@playwright/test').Page) =>
  page.locator('a[href^="/produkt/"]').filter({ visible: true }).first();

test.describe('Routes', () => {
  for (const path of ['/produkter', productPath(), categoryPath(), '/kasse']) {
    test(`${path} has exactly one h1`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
    });
  }

  test('sends the security headers', async ({ request }) => {
    const headers = (await request.get('/')).headers();
    expect(headers['content-security-policy']).toBe("frame-ancestors 'none'");
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
  });

  test('the skip link moves focus past the header', async ({ page }) => {
    await page.goto('/produkter');
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Hopp til hovedinnhold' });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });

  test('/ responds 200 and renders hero and products', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(visibleProductLink(page)).toBeVisible();
  });

  test('/produkter responds 200 and renders product list', async ({ page }) => {
    const response = await page.goto('/produkter');
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Produkter', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: /Herreklær/ })).toBeVisible();
    await expect(visibleProductLink(page)).toBeVisible();
  });

  test('/kategorier responds 200 and renders category links', async ({
    page,
  }) => {
    const response = await page.goto('/kategorier');
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Kategorier', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: TEST_CATEGORY.name, exact: true }),
    ).toHaveAttribute('href', categoryPath());
  });

  test('/produkt/[slug] responds 200 and renders the product', async ({
    page,
  }) => {
    const response = await page.goto(productPath());
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: TEST_PRODUCT.name, exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'KJØP' })).toBeVisible();
  });

  test('/kategori/[slug] responds 200 and renders category products', async ({
    page,
  }) => {
    const response = await page.goto(categoryPath());
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: TEST_CATEGORY.name, exact: true }),
    ).toBeVisible();
    await expect(
      page.locator(`a[href="${productPath()}"]`).filter({ visible: true }).first(),
    ).toBeVisible();
  });

  test('/handlekurv responds 200 and renders empty cart state', async ({
    page,
  }) => {
    const response = await page.goto('/handlekurv');
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Handlekurv', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Ingen produkter i handlekurven' }),
    ).toBeVisible();
  });

  test('/kasse responds 200 and renders title', async ({ page }) => {
    const response = await page.goto('/kasse');
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Kasse', exact: true }),
    ).toBeVisible();
  });

  test('/logg-inn responds 200 and renders login form', async ({ page }) => {
    const response = await page.goto('/logg-inn');
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Logg inn', exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel('Brukernavn eller e-post')).toBeVisible();
    await expect(page.getByLabel('Passord')).toBeVisible();
    // Lets password managers fill in the form
    await expect(page.getByLabel('Brukernavn eller e-post')).toHaveAttribute(
      'autocomplete',
      'username',
    );
    await expect(page.getByLabel('Passord')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );
  });
});
