import { test, expect } from '@/tests/helpers/test';

test.describe('Mobile menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Meny' });
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await toggle.click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
  });

  test('sits directly above the bottom bar, across the full width', async ({ page }) => {
    const bar = await page.locator('nav#footer').boundingBox();
    // Wait for the entry animation to finish before measuring
    await expect
      .poll(async () => {
        const menu = await page.locator('#mobile-menu').boundingBox();
        return menu && bar && Math.abs(menu.y + menu.height - bar.y);
      })
      .toBeLessThanOrEqual(1);
    const menu = await page.locator('#mobile-menu').boundingBox();
    expect(menu?.width).toBe(390);
  });

  test('closes with the button, without waiting for an animation', async ({ page }) => {
    await page.getByRole('button', { name: 'Meny' }).click();
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });

  test('closes with Escape and returns focus to the button', async ({ page }) => {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Meny' })).toBeFocused();
  });

  test('closes when tapping outside', async ({ page }) => {
    await page.mouse.click(195, 60);
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });

  test('closes when a link is chosen', async ({ page }) => {
    await page.locator('#mobile-menu').getByRole('link', { name: 'Kategorier' }).click();
    await expect(page).toHaveURL(/\/kategorier$/);
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });

  test('closes when the link leads to the current page', async ({ page }) => {
    await page.locator('#mobile-menu').getByRole('link', { name: 'Hjem' }).click();
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });
});
