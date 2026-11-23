import { test, expect } from '../../fixtures/app.fixture';

test.describe('Cart (guest)', () => {
  test('empty cart drawer shows empty message', async ({ homePage }) => {
    await homePage.open();
    await homePage.assertCartBadgeEmpty();
    await homePage.openCart();
    await homePage.assertCartDrawerEmpty();
  });

  test('empty cart page shows empty message', async ({ cartPage }) => {
    await cartPage.open();
    await cartPage.assertEmpty();
  });

  test('adding the same cat with same options increases quantity', async ({
    homePage,
    cartPage,
  }) => {
    const price = await (async () => {
      await homePage.open();
      return homePage.getCatPrice(0);
    })();

    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(2);

    await cartPage.open();
    await cartPage.assertItemsCount(1);
    await cartPage.assertQuantity(0, 2);
    await cartPage.assertTotal(price * 2);
  });

  test('two different cats are separate lines and total is their sum', async ({
    homePage,
    cartPage,
  }) => {
    await homePage.open();
    const p0 = await homePage.getCatPrice(0);
    const p1 = await homePage.getCatPrice(1);

    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await homePage.addCatToCart(1);
    await homePage.assertCartBadgeCount(2);

    await cartPage.open();
    await cartPage.assertItemsCount(2);
    await cartPage.assertTotal(p0 + p1);
  });

  test('+ and − change quantity, total and badge; quantity never below 1', async ({
    homePage,
    cartPage,
  }) => {
    await homePage.open();
    const price = await homePage.getCatPrice(0);
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await cartPage.open();

    await cartPage.increase(0);
    await cartPage.assertQuantity(0, 2);
    await cartPage.increase(0);
    await cartPage.assertQuantity(0, 3);
    await cartPage.assertTotal(price * 3);
    await homePage.assertCartBadgeCount(3);

    await cartPage.decrease(0);
    await cartPage.assertQuantity(0, 2);
    await cartPage.decrease(0);
    await cartPage.assertQuantity(0, 1);
    await cartPage.decrease(0);
    await cartPage.assertQuantity(0, 1);
    await cartPage.assertTotal(price);
  });

  test('quantity can be typed into the input', async ({ homePage, cartPage }) => {
    await homePage.open();
    const price = await homePage.getCatPrice(0);
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await cartPage.open();

    await cartPage.quantityInput(0).fill('5');
    await cartPage.assertQuantity(0, 5);
    await cartPage.assertTotal(price * 5);
    await homePage.assertCartBadgeCount(5);
  });

  test('remove item empties the cart', async ({ homePage, cartPage }) => {
    await homePage.open();
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await cartPage.open();

    await cartPage.remove(0);
    await cartPage.assertEmpty();
    await homePage.assertCartBadgeEmpty();
  });

  test('clear cart removes all items', async ({ homePage, cartPage }) => {
    await homePage.open();
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await homePage.addCatToCart(1);
    await homePage.assertCartBadgeCount(2);
    await cartPage.open();

    await cartPage.clear();
    await cartPage.assertEmpty();
    await homePage.assertCartBadgeEmpty();
  });

  test('cart drawer shows item and total', async ({ homePage, page }) => {
    await homePage.open();
    const name = await homePage.getCatName(0);
    const price = await homePage.getCatPrice(0);
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);

    await homePage.openCart();
    const drawer = page.locator('.cart-drawer');
    await expect(drawer.locator('.cart-drawer__item-title')).toHaveText(name);
    await expect(drawer.locator('.cart-drawer__total strong')).toHaveText(
      `${price.toFixed(2)} ₽`,
    );
  });

  test('guest cart persists after page reload', async ({ homePage, cartPage, page }) => {
    await homePage.open();
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);

    await page.reload();
    await homePage.assertCartBadgeCount(1);
    await cartPage.open();
    await cartPage.assertItemsCount(1);
  });

  test('guest carts are isolated between browser sessions', async ({ homePage, browser }) => {
    await homePage.open();
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);

    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await otherPage.goto('/');
    await expect(otherPage.getByTestId('homePageHeader')).toBeVisible();
    await expect(otherPage.getByTestId('openCartButton')).toHaveText('Корзина');
    await otherContext.close();
  });
});
