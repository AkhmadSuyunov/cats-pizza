import { test, expect } from '../../fixtures/app.fixture';
import { EXTRA_PRICE } from '../data/testData';

test.describe('Cat options modal', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('opens with cat name, base price and default options', async ({ homePage }) => {
    const name = await homePage.getCatName(0);
    const price = await homePage.getCatPrice(0);

    await homePage.openCatModal(0);

    await expect(homePage.catModal.getByTestId('modalTitle')).toHaveText(name);
    await expect(homePage.catModal.getByRole('radio', { name: 'Средняя' })).toBeChecked();
    await expect(homePage.catModal.getByRole('radio', { name: 'Игровой' })).toBeChecked();
    for (const cb of await homePage.catModal.getByRole('checkbox').all()) {
      await expect(cb).not.toBeChecked();
    }
    await homePage.assertModalTotal(price);
  });

  test('each extra option adds 500 to total, unchecking removes it', async ({ homePage }) => {
    const price = await homePage.getCatPrice(0);
    await homePage.openCatModal(0);

    await homePage.configureCat({ extras: ['Игрушка'] });
    await homePage.assertModalTotal(price + EXTRA_PRICE);

    await homePage.configureCat({ extras: ['Когтеточка', 'Лежанка', 'Страховка на год'] });
    await homePage.assertModalTotal(price + 4 * EXTRA_PRICE);

    await homePage.catModal.getByRole('checkbox', { name: 'Игрушка' }).uncheck();
    await homePage.assertModalTotal(price + 3 * EXTRA_PRICE);
  });

  test('fur type and activity do not change the price', async ({ homePage }) => {
    const price = await homePage.getCatPrice(0);
    await homePage.openCatModal(0);
    await homePage.configureCat({ fur: 'Длинная', activity: 'Супер-активный' });
    await homePage.assertModalTotal(price);
  });

  test('Cancel closes modal without adding to cart', async ({ homePage }) => {
    await homePage.openCatModal(0);
    await homePage.cancelCatModal();
    await expect(homePage.catModal).toBeHidden();
    await homePage.assertCartBadgeEmpty();
  });

  test('Escape closes modal without adding to cart', async ({ homePage, page }) => {
    await homePage.openCatModal(0);
    await page.keyboard.press('Escape');
    await expect(homePage.catModal).toBeHidden();
    await homePage.assertCartBadgeEmpty();
  });

  test('chosen options and price are carried to the cart', async ({ homePage, cartPage }) => {
    const price = await homePage.getCatPrice(0);
    const options = {
      fur: 'Короткая',
      activity: 'Спокойный',
      extras: ['Игрушка', 'Лежанка'],
    } as const;

    await homePage.addCatToCart(0, { ...options, extras: [...options.extras] });
    await homePage.assertCartBadgeCount(1);

    await cartPage.open();
    await cartPage.assertItemsCount(1);
    await cartPage.assertItemOptions(0, { ...options, extras: [...options.extras] });
    await cartPage.assertTotal(price + 2 * EXTRA_PRICE);
  });
});
