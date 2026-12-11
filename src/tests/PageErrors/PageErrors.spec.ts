import { test, expect } from '@/tests/helpers/test';

/**
 * Guards the shared fixture in helpers/test.ts: a page error must fail the test.
 * Each test first checks that the error really happened, then `test.fail()` inverts the
 * result, so it passes only when the fixture also fails the test because of that error.
 */

test.describe('Page errors', () => {
  test('an uncaught exception fails the test', async ({ page }) => {
    test.fail();
    await page.goto('/');
    const pageError = page.waitForEvent('pageerror');
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('Uncaught test error');
      });
    });
    expect((await pageError).message).toContain('Uncaught test error');
  });

  test('an unhandled promise rejection fails the test', async ({ page }) => {
    test.fail();
    await page.goto('/');
    const pageError = page.waitForEvent('pageerror');
    await page.evaluate(() => {
      void Promise.reject(new Error('Unhandled test rejection'));
    });
    expect((await pageError).message).toContain('Unhandled test rejection');
  });

  test("WebKit's CORS error for GraphQL does not fail the test", async ({
    page,
  }) => {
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

  test.describe('when the error is expected', () => {
    test.use({ allowedPageErrors: [/Expected test error/] });

    test('does not fail the test', async ({ page }) => {
      await page.goto('/');
      const pageError = page.waitForEvent('pageerror');
      await page.evaluate(() => {
        setTimeout(() => {
          throw new Error('Expected test error');
        });
      });
      expect((await pageError).message).toBe('Expected test error');
    });
  });
});
