import { expect, type Page } from '@playwright/test';
import { attachScreenshot } from '../utils/screenshot';

export class OrdersPage {
  constructor(private page: Page) {
    this.page = page;
  }

  get orders() {
    return this.page.getByTestId('ordersList').locator(':scope > li');
  }

  async open() {
    await this.page.goto('/orders');
  }

  async openOrdersBtn() {
    await this.page.getByTestId('openOrdersButton').click();
  }

  async assertHasOrder() {
    await expect(this.page.getByTestId('ordersList').getByRole('listitem').first()).toBeVisible();
    await attachScreenshot(this.page, 'Мои заказы: список');
  }

  async assertOrdersCount(count: number) {
    await expect(this.orders).toHaveCount(count);
    await attachScreenshot(this.page, `Мои заказы: ${count} шт.`);
  }

  async assertNoOrders() {
    await expect(this.page.getByText('Заказов пока нет.')).toBeVisible();
    await attachScreenshot(this.page, 'Мои заказы: пусто');
  }

  async assertOrder(index: number, expected: { total: number; itemText?: string }) {
    const order = this.orders.nth(index);
    await expect(order).toContainText(`${expected.total.toFixed(2)} ₽`);
    if (expected.itemText) await expect(order).toContainText(expected.itemText);
  }
}
