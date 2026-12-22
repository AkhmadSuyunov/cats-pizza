import { expect, type Page } from '@playwright/test';
import { attachScreenshot } from '../utils/screenshot';

export class AuthModal {
  constructor(private page: Page) {
    this.page = page;
  }

  async openModal() {
    await this.page.getByTestId('signInButton').click();
  }

  async singIn(email: string, password: string) {
    await this.openModal();
    // The modal remembers its last tab (e.g. "Регистрация" after a sign-up), so switch explicitly.
    const loginTab = this.page.locator('.modal').getByRole('button', { name: 'Вход', exact: true });
    if (await loginTab.isEnabled()) await loginTab.click();
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Пароль:', { exact: true }).fill(password);
    await this.page.getByTestId('signInOrSignUpButton').click();
  }

  async singUp(name: string, email: string, password: string, confirm: string = password) {
    await this.openModal();
    await this.page.getByTestId('registerButton').click();
    await this.page.getByLabel('Имя').fill(name);
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Пароль:', { exact: true }).fill(password);
    await this.page.getByLabel('Повторите пароль:', { exact: true }).fill(confirm);
    await this.page.getByTestId('signInOrSignUpButton').click();
  }

  async signOut() {
    await this.page.getByTestId('signOutButton').click();
  }

  async assertSignedIn() {
    await expect(this.page.getByTestId('signOutButton')).toBeVisible();
    await attachScreenshot(this.page, 'Авторизация: пользователь вошёл');
  }

  async assertSignedOut() {
    await expect(this.page.getByTestId('signInButton')).toBeVisible();
    await expect(this.page.getByTestId('signOutButton')).toBeHidden();
  }

  async assertModalOpen() {
    await expect(this.page.getByTestId('modalTitle')).toHaveText('Авторизация');
  }

  async assertError(message: string) {
    await expect(this.page.locator('.modal .page-card__error')).toHaveText(message);
    await attachScreenshot(this.page, 'Авторизация: ошибка формы');
  }
}
