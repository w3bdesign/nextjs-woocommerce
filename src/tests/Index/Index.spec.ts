import { test, expect } from '@/tests/helpers/test';

test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('has exactly one h1 with the hero title', async ({ page }) => {
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText('Stripete Zig Zag Pute Sett');
    await expect(h1).toBeVisible();
  });

  test('shows the hero image with alt text', async ({ page }) => {
    await expect(
      page.getByRole('img', {
        name: 'Stripete Zig Zag puter i varme farger, arrangert på en sofa',
      }),
    ).toBeVisible();
  });

  test('"Se Utvalget" leads to the products page', async ({ page }) => {
    await page.getByRole('link', { name: 'Se Utvalget' }).click();
    await expect(page).toHaveURL(/\/produkter$/);
    await expect(
      page.getByRole('heading', { name: 'Produkter', exact: true }),
    ).toBeVisible();
  });
});
