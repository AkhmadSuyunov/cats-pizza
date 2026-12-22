import { expect, type Page } from '@playwright/test';
import { attachScreenshot } from '../utils/screenshot';

export type CatOptions = {
  fur?: 'Короткая' | 'Средняя' | 'Длинная';
  activity?: 'Спокойный' | 'Игровой' | 'Супер-активный';
  extras?: Array<'Игрушка' | 'Когтеточка' | 'Лежанка' | 'Страховка на год'>;
};

/**
 * Ждёт завершения стартовых запросов страницы. Гостевой cookie guestSessionId выдаётся
 * ответом на GET /api/cart, а в dev (StrictMode) таких запросов при загрузке два.
 * Если добавить товар раньше, сервер заведёт новую гостевую сессию и товар «потеряется».
 */
export async function waitForInitialRequests(page: Page) {
  await page.waitForLoadState('networkidle');
}

export class HomePage {
  constructor(private page: Page) {
    this.page = page;
  }

  get catModal() {
    return this.page.locator('.modal');
  }

  catCard(index: number) {
    return this.page.getByTestId(`catCard_${index}`);
  }

  async open() {
    await this.page.goto('');
    await waitForInitialRequests(this.page);
  }

  async getCatName(index = 0): Promise<string> {
    return (await this.catCard(index).locator('.cat-card__title').innerText()).trim();
  }

  async getCatPrice(index = 0): Promise<number> {
    const text = await this.catCard(index).locator('.cat-card__price').innerText();
    return Number.parseFloat(text);
  }

  async openCatModal(index = 0) {
    await this.catCard(index).getByTestId('addToCartButton').click();
    await expect(this.catModal).toBeVisible();
  }

  async configureCat(options: CatOptions) {
    if (options.fur) await this.catModal.getByRole('radio', { name: options.fur }).check();
    if (options.activity)
      await this.catModal.getByRole('radio', { name: options.activity }).check();
    for (const extra of options.extras ?? []) {
      await this.catModal.getByRole('checkbox', { name: extra }).check();
    }
  }

  async confirmCatModal() {
    await this.page.getByTestId('catModalAddToCartButton').click();
  }

  async cancelCatModal() {
    await this.catModal.getByRole('button', { name: 'Отмена' }).click();
  }

  async addFirstCatToCart() {
    await this.addCatToCart(0);
  }

  async addCatToCart(index: number, options: CatOptions = {}) {
    await this.openCatModal(index);
    await this.configureCat(options);
    await this.confirmCatModal();
  }

  async openCart() {
    await this.page.getByTestId('openCartButton').click();
  }

  async goToCartPage() {
    await this.page.getByTestId('goToCartPageButton').click();
  }

  async goToCheckoutFromCart() {
    await this.openCart();
    await this.goToCartPage();
    await this.page.getByTestId('makeOrderButton').click();
  }

  async assertLoaded() {
    await expect(this.page).toHaveURL('/');
    await expect(this.page.getByTestId('homePageHeader')).toBeVisible();
  }

  async assertCardsVisible() {
    const cards = this.page.getByTestId(/catCard_/);
    await expect(cards.first()).toBeVisible();
    await expect(cards).toHaveCount(9);
    await attachScreenshot(this.page, 'Каталог: карточки котиков');
  }

  async assertCartBadgeCount(count: number) {
    await expect(this.page.getByTestId('openCartButton')).toContainText(`(${count})`);
  }

  async assertCartBadgeEmpty() {
    await expect(this.page.getByTestId('openCartButton')).toHaveText('Корзина');
  }

  async assertModalTotal(total: number) {
    await expect(this.catModal.locator('.cat-modal__price strong')).toHaveText(
      `${total.toFixed(2)} ₽`,
    );
    await attachScreenshot(this.page, `Окно котика: итого ${total.toFixed(2)} ₽`);
  }

  async assertCartDrawerEmpty() {
    await expect(this.page.locator('.cart-drawer')).toContainText('Корзина пуста');
  }

  async assertCartPageOpened() {
    await expect(this.page).toHaveURL(/\/cart$/);
    await expect(this.page.getByRole('heading', { name: 'Корзина' })).toBeVisible();
    await attachScreenshot(this.page, 'Страница корзины');
  }
}
