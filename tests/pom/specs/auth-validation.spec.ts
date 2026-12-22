import { test } from '../../fixtures/app.fixture';
import { CleanUpApi } from '../api/CleanUpApi';
import { uniqueEmail } from '../data/testData';

test.describe('Auth validation', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('sign in with wrong password shows error', async ({ authPage, freshUser }) => {
    await authPage.singIn(freshUser.user.email, 'wrong-password');
    await authPage.assertError('Неверный email или пароль');
    await authPage.assertModalOpen();
  });

  test('sign in with unknown email shows error', async ({ authPage }) => {
    await authPage.singIn(uniqueEmail(), 'whatever');
    await authPage.assertError('Неверный email или пароль');
  });

  test('sign in with empty fields shows error', async ({ authPage, page }) => {
    await authPage.openModal();
    await page.getByTestId('signInOrSignUpButton').click();
    await authPage.assertError('Введите email и пароль.');
  });

  test('sign up with mismatched passwords shows error', async ({ authPage }) => {
    await authPage.singUp('John', uniqueEmail(), 'pass1', 'pass2');
    await authPage.assertError('Пароли не совпадают.');
    await authPage.assertModalOpen();
  });

  test('sign up without name shows error', async ({ authPage }) => {
    await authPage.singUp('', uniqueEmail(), 'pass1');
    await authPage.assertError('Введите имя.');
  });

  test('sign up with already registered email shows error', async ({ authPage, freshUser }) => {
    await authPage.singUp('John', freshUser.user.email, 'pass1');
    await authPage.assertError('Пользователь с таким email уже существует');
  });

  test('Escape closes the auth modal', async ({ authPage, page }) => {
    await authPage.openModal();
    await authPage.assertModalOpen();
    await page.keyboard.press('Escape');
    await authPage.assertSignedOut();
    await page.getByTestId('modalTitle').waitFor({ state: 'hidden' });
  });
});

test.describe('Auth session', () => {
  test('session persists after reload, sign out logs user out', async ({
    homePage,
    authPage,
    freshUser,
    page,
  }) => {
    await homePage.open();
    await authPage.singIn(freshUser.user.email, freshUser.password);
    await authPage.assertSignedIn();

    await page.reload();
    await authPage.assertSignedIn();

    await authPage.signOut();
    await authPage.assertSignedOut();

    await page.reload();
    await authPage.assertSignedOut();
  });

  test('newly registered user can sign out and sign in again', async ({
    homePage,
    authPage,
    request,
  }) => {
    const email = uniqueEmail();
    try {
      await homePage.open();
      await authPage.singUp('New User', email, 'secret1');
      await authPage.assertSignedIn();
      await authPage.signOut();
      await authPage.assertSignedOut();
      await authPage.singIn(email, 'secret1');
      await authPage.assertSignedIn();
    } finally {
      await new CleanUpApi(request).deleteUserByEmail(email);
    }
  });
});
