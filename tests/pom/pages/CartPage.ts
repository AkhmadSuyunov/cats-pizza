import { expect, type Page } from '@playwright/test';
import { waitForInitialRequests } from './HomePage';
import { attachScreenshot } from '../utils/screenshot';

export class CartPage {
  constructor(private page: Page) {
    this.page = page;
  }

  get items() {
    return this.page.locator('.cart-item');
  }

  item(index: number) {
    return this.items.nth(index);
  }

  quantityInput(index: number) {
    return this.item(index).getByRole('spinbutton');
  }

  async open() {
    await this.page.goto('/cart');
    await waitForInitialRequests(this.page);
  }

  async increase(index = 0) {
    await this.item(index).getByRole('button', { name: '+' }).click();
  }

  async decrease(index = 0) {
    await this.item(index).getByRole('button', { name: '−' }).click();
  }

  async remove(index = 0) {
    await this.item(index).getByRole('button', { name: 'Удалить' }).click();
  }

  async clear() {
    await this.page.getByRole('button', { name: 'Очистить корзину' }).click();
  }

  async clickMakeOrder() {
    await this.page.getByTestId('makeOrderButton').click();
  }

  async assertItemsCount(count: number) {
    await expect(this.items).toHaveCount(count);
  }

  async assertQuantity(index: number, quantity: number) {
    await expect(this.quantityInput(index)).toHaveValue(String(quantity));
  }

  async assertTotal(total: number) {
    await expect(this.page.locator('.cart-summary__total strong')).toHaveText(
      `${total.toFixed(2)} ₽`,
    );
    await attachScreenshot(this.page, `Корзина: итог ${total.toFixed(2)} ₽`);
  }

  async assertEmpty() {
    await expect(
      this.page.getByText('Корзина пуста. Добавьте котика с главной страницы.'),
    ).toBeVisible();
    await expect(this.items).toHaveCount(0);
    await attachScreenshot(this.page, 'Корзина: пусто');
  }

  async assertItemOptions(index: number, options: { fur: string; activity: string; extras?: string[] }) {
    const meta = this.item(index).locator('.cart-item__meta');
    await expect(meta).toContainText(`Шерсть: ${options.fur}`);
    await expect(meta).toContainText(`Активность: ${options.activity}`);
    if (options.extras?.length) {
      await expect(meta).toContainText(`Дополнительно: ${options.extras.join(', ')}`);
    }
  }
}
