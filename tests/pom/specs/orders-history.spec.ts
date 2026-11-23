import { test } from '../../fixtures/app.fixture';
import { EXTRA_PRICE, testAddress } from '../data/testData';

test('Orders history › guest with no orders sees empty state', async ({ ordersPage }) => {
  await ordersPage.open();
  await ordersPage.assertNoOrders();
});

test.describe('Orders history (signed in)', () => {
  test.use({ signedIn: true });

  test('new user with no orders sees empty state', async ({
    ordersPage,
  }) => {
    await ordersPage.open();
    await ordersPage.assertNoOrders();
  });

  test('order shows correct items, quantity and total', async ({
    homePage,
    cartPage,
    checkoutPage,
    ordersPage,
  }) => {
    await homePage.open();
    const name = await homePage.getCatName(0);
    const price = await homePage.getCatPrice(0) + EXTRA_PRICE;

    await homePage.addCatToCart(0, { extras: ['Игрушка'] });
    await homePage.assertCartBadgeCount(1);
    await cartPage.open();
    await cartPage.increase(0);
    await cartPage.assertQuantity(0, 2);
    await cartPage.clickMakeOrder();

    await checkoutPage.fillAddress(testAddress);
    await checkoutPage.submit();

    await ordersPage.openOrdersBtn();
    await ordersPage.assertOrdersCount(1);
    await ordersPage.assertOrder(0, {
      total: price * 2,
      itemText: `${name} × 2 — ${price.toFixed(2)} ₽`,
    });
  });

  test('multiple orders are all listed', async ({
    homePage,
    checkoutPage,
    ordersPage,
  }) => {
    for (let i = 0; i < 2; i++) {
      await homePage.open();
      await homePage.addCatToCart(i);
      await homePage.assertCartBadgeCount(1);
      await homePage.goToCheckoutFromCart();
      await checkoutPage.fillAddress(testAddress);
      await checkoutPage.submit();
      await homePage.assertCartBadgeEmpty();
    }

    await ordersPage.openOrdersBtn();
    await ordersPage.assertOrdersCount(2);
  });

  test("user's orders are not visible to a guest", async ({
    homePage,
    checkoutPage,
    ordersPage,
    authPage,
  }) => {
    await homePage.open();
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await homePage.goToCheckoutFromCart();
    await checkoutPage.fillAddress(testAddress);
    await checkoutPage.submit();
    await ordersPage.openOrdersBtn();
    await ordersPage.assertOrdersCount(1);

    await authPage.signOut();
    await authPage.assertSignedOut();
    await ordersPage.assertNoOrders();
  });
});
