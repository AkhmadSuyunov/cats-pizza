import { expect, type Page } from '@playwright/test';

export type Address = {
  city: string;
  street: string;
  house: string;
  apartment: string;
  comment: string;
};

export class CheckoutPage {
  constructor(private page: Page) {
    this.page = page;
  }

  async signInInCheckout(email: string, password: string) {
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Пароль').fill(password);
    await this.page.getByTestId('signInOrSignUpButton').click();
  }

  async fillAddress(address: Partial<Address>) {
    if (address.city !== undefined) await this.page.getByLabel('Город*:').fill(address.city);
    if (address.street !== undefined) await this.page.getByLabel('Улица*:').fill(address.street);
    if (address.house !== undefined) await this.page.getByLabel('Дом*:').fill(address.house);
    if (address.apartment !== undefined)
      await this.page.getByLabel('Квартира').fill(address.apartment);
    if (address.comment !== undefined)
      await this.page.getByLabel('Комментарий курьеру').fill(address.comment);
  }

  async selectPayment(payment: 'card' | 'cash') {
    const name = payment === 'card' ? 'Онлайн-картой' : 'Наличными курьеру';
    await this.page.getByRole('radio', { name }).check();
  }

  async approve() {
    await this.page.getByTestId('approveOrder').click();
  }

  async closeSubmitted() {
    await this.page.getByTestId('closeSubmittedModalButton').click();
  }

  async submit() {
    await this.approve();
    await expect(this.page.getByTestId('modalTitle')).toHaveText('Оформление доставки');
    await this.closeSubmitted();
  }

  async assertSummary(count: number, total: number) {
    const intro = this.page.locator('.modal .page-intro');
    await expect(intro).toContainText(`Котиков в заказе: ${count}`);
    await expect(intro).toContainText(`${total.toFixed(2)} ₽`);
  }

  async assertError(message: string) {
    await expect(this.page.locator('.modal .page-card__error')).toHaveText(message);
  }

  async assertSubmitted(texts: string[]) {
    await expect(this.page.getByTestId('modalTitle')).toHaveText('Заказ оформлен');
    for (const text of texts) {
      await expect(this.page.locator('.modal')).toContainText(text);
    }
  }
}
