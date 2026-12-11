import { test as base, expect } from '@playwright/test';

import { mockAlgolia } from '@/tests/helpers/algolia';

/**
 * Shared Playwright `test` for every E2E spec. Import `test` and `expect` from here,
 * not from '@playwright/test'.
 *
 * - Fails the test when the page throws an uncaught error or has an unhandled
 *   promise rejection (Playwright's `pageerror`). A broken script no longer passes
 *   just because the page still renders.
 * - Mocks Algolia with an empty index by default, so specs do not depend on real
 *   search keys (CI builds without them). Call `mockAlgolia` in a spec to return hits
 *   or errors; the later mock wins.
 */

/**
 * Page errors ignored in every test, because they come from the test setup, not the app.
 *
 * The WooCommerce backend does not allow CORS from localhost, so browser GraphQL
 * requests (cart, current user) are blocked in local and CI runs. Chromium and Firefox
 * only log this to the console; WebKit also reports it as a page error:
 * "Fetch API cannot load https://…/graphql due to access control checks."
 */
const IGNORED_PAGE_ERRORS: RegExp[] = [
  /\/graphql due to access control checks\.?$/,
];

interface PageErrorOptions {
  /** Page errors a test expects, e.g. when it simulates a failing service. */
  allowedPageErrors: RegExp[];
}

export const test = base.extend<PageErrorOptions>({
  allowedPageErrors: [[], { option: true }],

  // `provide` is Playwright's fixture callback (usually named `use`, which trips the React hooks lint rule)
  page: async ({ page, allowedPageErrors }, provide, testInfo) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await mockAlgolia(page);

    await provide(page);

    const unexpected = pageErrors.filter(
      (error) =>
        ![...IGNORED_PAGE_ERRORS, ...allowedPageErrors].some((pattern) =>
          pattern.test(error.message),
        ),
    );
    if (unexpected.length) {
      await testInfo.attach('page-errors', {
        body: unexpected
          // WebKit errors can have an empty stack, so the message is always included
          .map((error) =>
            [error.message, error.stack].filter(Boolean).join('\n'),
          )
          .join('\n\n'),
        contentType: 'text/plain',
      });
    }
    expect(
      unexpected.map((error) => error.message),
      'The page threw uncaught errors or unhandled promise rejections',
    ).toEqual([]);
  },
});

export { expect };
