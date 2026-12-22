import { test, expect } from '../../fixtures/app.fixture';
import { testAddress } from '../data/testData';

test.describe('Checkout', () => {
  test('guest clicking "make order" is asked to sign in', async ({
    homePage,
    authPage,
    cartPage,
  }) => {
    await homePage.open();
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await cartPage.open();
    await cartPage.clickMakeOrder();
    await authPage.assertModalOpen();
  });

  test('guest cart is merged into user cart after sign in at checkout', async ({
    homePage,
    checkoutPage,
    freshUser,
  }) => {
    await homePage.open();
    const price = await homePage.getCatPrice(0);
    await homePage.addCatToCart(0);
    await homePage.assertCartBadgeCount(1);
    await homePage.goToCheckoutFromCart();
    await checkoutPage.signInInCheckout(freshUser.user.email, freshUser.password);

    await checkoutPage.assertSummary(1, price);
    await homePage.assertCartBadgeCount(1);
  });

  test.describe('signed in', () => {
    test.use({ signedIn: true });

    test('summary shows items count and total', async ({
      homePage,
      checkoutPage,
    }) => {
      await homePage.open();
      const p0 = await homePage.getCatPrice(0);
      const p1 = await homePage.getCatPrice(1);
      await homePage.addCatToCart(0);
      await homePage.assertCartBadgeCount(1);
      await homePage.addCatToCart(1);
      await homePage.assertCartBadgeCount(2);

      await homePage.goToCheckoutFromCart();
      await checkoutPage.assertSummary(2, p0 + p1);
    });

    for (const missing of ['city', 'street', 'house'] as const) {
      test(`required field "${missing}" is validated`, async ({
        homePage,
        checkoutPage,
      }) => {
        await homePage.open();
        await homePage.addCatToCart(0);
        await homePage.assertCartBadgeCount(1);
        await homePage.goToCheckoutFromCart();

        await checkoutPage.fillAddress({ ...testAddress, [missing]: '' });
        await checkoutPage.approve();
        await checkoutPage.assertError('Пожалуйста, заполните обязательные поля адреса.');
      });
    }

    test('whitespace-only address is rejected', async ({
      homePage,
      checkoutPage,
    }) => {
      await homePage.open();
      await homePage.addCatToCart(0);
      await homePage.assertCartBadgeCount(1);
      await homePage.goToCheckoutFromCart();

      await checkoutPage.fillAddress({ city: '   ', street: '   ', house: '   ' });
      await checkoutPage.approve();
      await checkoutPage.assertError('Пожалуйста, заполните обязательные поля адреса.');
    });

    test('confirmation shows address and card payment; cart is cleared', async ({
      homePage,
      checkoutPage,
      cartPage,
    }) => {
      await homePage.open();
      await homePage.addCatToCart(0);
      await homePage.assertCartBadgeCount(1);
      await homePage.goToCheckoutFromCart();

      await checkoutPage.fillAddress(testAddress);
      await checkoutPage.approve();
      await checkoutPage.assertSubmitted([
        `${testAddress.city}, ${testAddress.street}, дом ${testAddress.house}, кв. ${testAddress.apartment}`,
        'Способ оплаты: Онлайн-картой.',
      ]);
      await checkoutPage.closeSubmitted();

      await homePage.assertCartBadgeEmpty();
      await cartPage.assertEmpty();
    });

    test('cash payment without apartment is shown in confirmation', async ({
      homePage,
      checkoutPage,
      page,
    }) => {
      await homePage.open();
      await homePage.addCatToCart(0);
      await homePage.assertCartBadgeCount(1);
      await homePage.goToCheckoutFromCart();

      await checkoutPage.fillAddress({ city: 'Tashkent', street: 'Amir Temur', house: '5' });
      await checkoutPage.selectPayment('cash');
      await checkoutPage.approve();
      await checkoutPage.assertSubmitted([
        'Tashkent, Amir Temur, дом 5.',
        'Способ оплаты: Наличными курьеру.',
      ]);
      await expect(page.locator('.modal')).not.toContainText('кв.');
    });
  });
});
