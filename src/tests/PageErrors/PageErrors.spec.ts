import { test, expect } from '@/tests/helpers/test';

/**
 * Guards the shared fixture in helpers/test.ts: a page error must fail the test.
 * `test.fail()` inverts the result, so these pass only when the fixture catches the error.
 */

test.describe('Sidefeil', () => {
  test('et ufanget unntak feiler testen', async ({ page }) => {
    test.fail();
    await page.goto('/');
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('Ufanget testfeil');
      });
    });
    await expect
      .poll(() => page.evaluate(() => document.readyState))
      .toBe('complete');
    await page.waitForTimeout(100);
  });

  test('et uhåndtert promise-avslag feiler testen', async ({ page }) => {
    test.fail();
    await page.goto('/');
    await page.evaluate(() => {
      void Promise.reject(new Error('Uhåndtert testavslag'));
    });
    await page.waitForTimeout(100);
  });

  test.describe('når feilen er forventet', () => {
    test.use({ allowedPageErrors: [/Forventet testfeil/] });

    test('feiler ikke testen', async ({ page }) => {
      await page.goto('/');
      const pageError = page.waitForEvent('pageerror');
      await page.evaluate(() => {
        setTimeout(() => {
          throw new Error('Forventet testfeil');
        });
      });
      expect((await pageError).message).toBe('Forventet testfeil');
    });
  });
});
