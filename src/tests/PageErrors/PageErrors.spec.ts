import { test, expect } from '@/tests/helpers/test';

/**
 * Guards the shared fixture in helpers/test.ts: a page error must fail the test.
 * Each test first checks that the error really happened, then `test.fail()` inverts the
 * result, so it passes only when the fixture also fails the test because of that error.
 */

test.describe('Sidefeil', () => {
  test('et ufanget unntak feiler testen', async ({ page }) => {
    test.fail();
    await page.goto('/');
    const pageError = page.waitForEvent('pageerror');
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('Ufanget testfeil');
      });
    });
    expect((await pageError).message).toContain('Ufanget testfeil');
  });

  test('et uhåndtert promise-avslag feiler testen', async ({ page }) => {
    test.fail();
    await page.goto('/');
    const pageError = page.waitForEvent('pageerror');
    await page.evaluate(() => {
      void Promise.reject(new Error('Uhåndtert testavslag'));
    });
    expect((await pageError).message).toContain('Uhåndtert testavslag');
  });

  test('WebKits CORS-feil mot GraphQL feiler ikke testen', async ({ page }) => {
    await page.goto('/');
    const pageError = page.waitForEvent('pageerror');
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error(
          'Fetch API cannot load https://example.test/graphql due to access control checks.',
        );
      });
    });
    expect((await pageError).message).toContain('access control checks');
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
