import { test as setup, expect } from '@playwright/test';
import { ApiClient } from '../pom/api/ApiClient';
import { HomePage } from '../pom/pages/HomePage';
import { AuthModal } from '../pom/pages/AuthModal';
import { AUTH_FILE, testUsers } from '../pom/data/testData';

/**
 * Setup-проект: один раз входит под testUsers.existing через UI и сохраняет
 * состояние браузера (localStorage['auth'] с токеном + cookies) в AUTH_FILE.
 * Тесты подключают его через `test.use({ storageState: AUTH_FILE })`.
 */
setup('authenticate as existing user', async ({ page, request }) => {
  // На чистой базе (CI) пользователя нет в seed — создаём; 400 «уже существует» — норма.
  const reg = await new ApiClient(request).register({ name: 'John', ...testUsers.existing });
  expect([201, 400]).toContain(reg.status());

  const homePage = new HomePage(page);
  const authModal = new AuthModal(page);

  await homePage.open();
  await authModal.singIn(testUsers.existing.email, testUsers.existing.password);
  await authModal.assertSignedIn();

  await page.context().storageState({ path: AUTH_FILE });
});
