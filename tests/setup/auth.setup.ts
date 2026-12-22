import { test as setup } from '@playwright/test';
import { HomePage } from '../pom/pages/HomePage';
import { AuthModal } from '../pom/pages/AuthModal';
import { AUTH_FILE, testUsers } from '../pom/data/testData';

/**
 * Setup-проект: один раз входит под testUsers.existing через UI и сохраняет
 * состояние браузера (localStorage['auth'] с токеном + cookies) в AUTH_FILE.
 * Тесты подключают его через `test.use({ storageState: AUTH_FILE })`.
 */
setup('authenticate as existing user', async ({ page }) => {
  const homePage = new HomePage(page);
  const authModal = new AuthModal(page);

  await homePage.open();
  await authModal.singIn(testUsers.existing.email, testUsers.existing.password);
  await authModal.assertSignedIn();

  await page.context().storageState({ path: AUTH_FILE });
});
