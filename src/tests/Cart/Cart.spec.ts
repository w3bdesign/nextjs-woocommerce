import { test, expect } from '@/tests/helpers/test';
import { mockWooGraphql, MOCK_SESSION_TOKEN } from '@/tests/helpers/mockWooGraphql';
import { TEST_PRODUCT, productPath } from '@/tests/helpers/testData';

/**
 * End-to-end cart flow.
 * Exercises ApolloProvider, the WooCommerce session middleware/afterware,
 * the Zustand cart store, the header cart badge, client-side navigation and
 * the /kasse pathname check.
 *
 * Browser-side GraphQL is mocked (see helpers/mockWooGraphql.ts) so the test
 * does not depend on the backend's CORS configuration; SSR data is still real.
 */

const PRODUCT = { ...TEST_PRODUCT };

test.describe('Cart flow', () => {
  test('add to cart updates header count, cart page and checkout', async ({
    page,
  }) => {
    const mock = await mockWooGraphql(page, PRODUCT);

    await page.goto(productPath(PRODUCT.slug));

    const buyButton = page.getByRole('button', { name: 'KJØP' });
    await expect(buyButton).toBeEnabled();
    await buyButton.click();

    // Header cart badge shows one product
    const cartBadge = page
      .locator('a[href="/handlekurv"] span span')
      .filter({ visible: true })
      .first();
    await expect(cartBadge).toHaveText('1');
    expect(mock.requests).toContain('addToCart');

    // Afterware stored the WooCommerce session token
    const session = await page.evaluate(() =>
      localStorage.getItem('woo-session:v1'),
    );
    expect(JSON.parse(session ?? '{}').token).toBe(MOCK_SESSION_TOKEN);

    // Client-side navigation to the cart page via the header link
    await page
      .getByRole('link', { name: 'Handlekurv' })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/handlekurv$/);
    // Wait for the new page to render before asserting on its content
    await expect(
      page.getByRole('heading', { name: 'Handlekurv', exact: true, level: 1 }),
    ).toBeVisible();
    // Cart rows render the product name as <h2>
    const cartRow = page.getByRole('heading', {
      name: PRODUCT.name,
      exact: true,
      level: 2,
    });
    await expect(cartRow).toBeVisible();
    await expect(
      page.getByLabel(`Antall ${PRODUCT.name}`, { exact: true }),
    ).toHaveValue('1');

    // Proceed to checkout
    await page.getByRole('button', { name: 'GÅ TIL KASSE' }).click();
    await expect(page).toHaveURL(/\/kasse$/);
    await expect(
      page.getByRole('heading', { name: 'Kasse', exact: true, level: 1 }),
    ).toBeVisible();
    await expect(cartRow).toBeVisible();
    // Checkout page hides the "go to checkout" button (pathname check)
    await expect(
      page.getByRole('button', { name: 'GÅ TIL KASSE' }),
    ).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'BESTILL' })).toBeVisible();
  });

  test('the chosen quantity is added from the product page', async ({ page }) => {
    const mock = await mockWooGraphql(page, PRODUCT);

    await page.goto(productPath(PRODUCT.slug));

    const buyButton = page.getByRole('button', { name: 'KJØP' });
    await expect(buyButton).toBeEnabled();
    const increase = page.getByRole('button', { name: `Øk antall ${PRODUCT.name}` });
    await increase.click();
    await increase.click();
    await expect(page.getByLabel(`Antall ${PRODUCT.name}`, { exact: true })).toHaveValue('3');
    await buyButton.click();

    const cartBadge = page
      .locator('a[href="/handlekurv"] span span')
      .filter({ visible: true })
      .first();
    await expect(cartBadge).toHaveText('3');
    expect(mock.requests.filter((r) => r === 'addToCart')).toHaveLength(1);
    expect(mock.quantity).toBe(3);
  });

  test('a filled cart shows a loading skeleton, never the empty message, while it loads', async ({
    page,
  }) => {
    await mockWooGraphql(page, PRODUCT, {
      initialQuantity: 2,
      cartDelayMs: 1500,
    });

    const hydrationErrors: string[] = [];
    page.on('pageerror', (error) => {
      if (/hydrat/i.test(error.message)) hydrationErrors.push(error.message);
    });
    page.on('console', (message) => {
      if (message.type() === 'error' && /hydrat/i.test(message.text())) {
        hydrationErrors.push(message.text());
      }
    });

    // Record if the empty-cart message is ever rendered, however briefly
    await page.addInitScript(() => {
      const win = window as Window & { __emptyCartShown?: boolean };
      win.__emptyCartShown = false;
      new MutationObserver(() => {
        if (document.body?.textContent?.includes('Ingen produkter i handlekurven')) {
          win.__emptyCartShown = true;
        }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });

    const response = await page.goto('/handlekurv');

    // The server cannot see the browser cart, so it must not claim the cart is empty
    expect(await response?.text()).not.toContain('Ingen produkter i handlekurven');

    await expect(page.getByText('Laster handlekurv…')).toBeAttached();
    await expect(
      page.getByRole('heading', { name: PRODUCT.name, exact: true, level: 2 }),
    ).toBeVisible();
    await expect(page.getByText('Laster handlekurv…')).toHaveCount(0);

    expect(
      await page.evaluate(
        () => (window as Window & { __emptyCartShown?: boolean }).__emptyCartShown,
      ),
    ).toBe(false);
    expect(hydrationErrors).toEqual([]);
  });

  test('a product without an image shows an icon and requests no fallback file', async ({
    page,
  }) => {
    const productWithoutImage = { ...PRODUCT, hasImage: false };
    await mockWooGraphql(page, productWithoutImage, { initialQuantity: 1 });

    const placeholderRequests: string[] = [];
    page.on('request', (request) => {
      if (/placeholder/i.test(request.url())) placeholderRequests.push(request.url());
    });

    await page.goto('/handlekurv');

    await expect(
      page.getByRole('img', { name: `Ingen bilde av ${PRODUCT.name}` }),
    ).toBeVisible();
    expect(placeholderRequests).toEqual([]);
  });

  test('quantity changes show at once, without an overlay, and are sent as one request', async ({
    page,
  }) => {
    // WooCommerce answers updates after 1.5 s, so anything visible sooner is optimistic
    const mock = await mockWooGraphql(page, PRODUCT, {
      initialQuantity: 1,
      updateDelayMs: 1500,
    });

    await page.goto('/handlekurv');
    const quantity = page.getByLabel(`Antall ${PRODUCT.name}`, { exact: true });
    await expect(quantity).toHaveValue('1');
    const cartFetches = mock.requests.filter((r) => r === 'GET_CART').length;

    const increase = page.getByRole('button', { name: `Øk antall ${PRODUCT.name}` });
    // Two quick clicks from inside the page. Two separate Playwright clicks can be
    // more than UPDATE_DELAY_MS apart on a loaded machine (seen: 415 ms in WebKit),
    // which rightly gives two requests. The second click waits only until React
    // has shown the first (a frame or two), like a fast double click.
    await increase.evaluate(async (button: HTMLButtonElement, label) => {
      const input = document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
      button.click();
      while (input?.value !== '2') {
        await new Promise(requestAnimationFrame);
      }
      button.click();
    }, `Antall ${PRODUCT.name}`);

    // Shown well before the backend could have answered, and the page stays usable
    const subtotal = page.getByText('Subtotal').locator('xpath=following-sibling::*[1]');
    await expect(quantity).toHaveValue('3', { timeout: 1000 });
    await expect(subtotal).toHaveText('kr 2 097,00', { timeout: 1000 });
    await expect(page.getByText(/Oppdaterer/)).toHaveCount(0);
    await expect(increase).toBeEnabled();
    await expect(page.getByRole('button', { name: 'GÅ TIL KASSE' })).toBeDisabled();

    // Once confirmed: the server's cart is shown, checkout is open again
    await expect(page.getByRole('button', { name: 'GÅ TIL KASSE' })).toBeEnabled({
      timeout: 5000,
    });
    await expect(quantity).toHaveValue('3');
    await expect(subtotal).toHaveText('kr 2 097,00');
    const cartBadge = page
      .locator('a[href="/handlekurv"] span span')
      .filter({ visible: true })
      .first();
    await expect(cartBadge).toHaveText('3');

    // Two clicks, one request, and the returned cart made a refetch unnecessary
    expect(mock.requests.filter((r) => r === 'updateItemQuantities')).toHaveLength(1);
    expect(mock.requests.filter((r) => r === 'GET_CART')).toHaveLength(cartFetches);
    expect(mock.quantity).toBe(3);
  });

  test('removing the last line empties the cart at once', async ({ page }) => {
    const mock = await mockWooGraphql(page, PRODUCT, {
      initialQuantity: 1,
      updateDelayMs: 1500,
    });

    await page.goto('/handlekurv');
    const cartBadge = page
      .locator('a[href="/handlekurv"] span span')
      .filter({ visible: true });
    await expect(cartBadge.first()).toHaveText('1');

    await page
      .getByRole('button', { name: `Fjern ${PRODUCT.name} fra handlekurven` })
      .click();

    await expect(
      page.getByRole('heading', { name: 'Ingen produkter i handlekurven' }),
    ).toBeVisible({ timeout: 1000 });
    // The header badge goes at once too, while WooCommerce is still answering
    await expect(cartBadge).toHaveCount(0, { timeout: 1000 });
    await expect
      .poll(() => mock.requests.filter((r) => r === 'updateItemQuantities').length, {
        timeout: 5000,
      })
      .toBe(1);
    expect(mock.quantity).toBe(0);
  });
});
