/* eslint-disable react-hooks/rules-of-hooks */
import { test as base, type Page } from '@playwright/test';
import { HomePage } from '../pom/pages/HomePage';
import { AuthModal } from '../pom/pages/AuthModal';
import { CheckoutPage } from '../pom/pages/CheckoutPage';
import { OrdersPage } from '../pom/pages/OrdersPage';
import { CartPage } from '../pom/pages/CartPage';
import { ApiClient, type AuthSession } from '../pom/api/ApiClient';
import { CleanUpApi } from '../pom/api/CleanUpApi';
import { uniqueEmail } from '../pom/data/testData';

type FreshUser = AuthSession & { password: string };

type MyOptions = {
  /** `test.use({ signedIn: true })` signs the browser in as a throwaway user for every test. */
  signedIn: boolean;
};

type MyFixtures = {
  homePage: HomePage;
  authPage: AuthModal;
  checkoutPage: CheckoutPage;
  ordersPage: OrdersPage;
  cartPage: CartPage;
  api: ApiClient;
  /** A throwaway user registered via API; deleted (with its orders) after the test. */
  freshUser: FreshUser;
  /** Same as freshUser, but the browser is already signed in as that user. */
  signedInUser: FreshUser;
  _autoSignIn: void;
};

const signInBrowser = async (page: Page, session: AuthSession) => {
  // The app restores auth from localStorage['auth'] on load.
  await page.addInitScript((auth) => {
    if (!window.localStorage.getItem('auth')) {
      window.localStorage.setItem('auth', JSON.stringify(auth));
    }
  }, { user: session.user, token: session.token });
};

export const test = base.extend<MyOptions & MyFixtures>({
  signedIn: [false, { option: true }],
  _autoSignIn: [
    async ({ signedIn, page, api, request }, use) => {
      if (!signedIn) return use();
      const email = uniqueEmail();
      await signInBrowser(page, await api.createUserSession('Test User', email, 'test123'));
      await use();
      await new CleanUpApi(request).deleteUserByEmail(email);
    },
    { auto: true },
  ],
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  authPage: async ({ page }, use) => {
    await use(new AuthModal(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  ordersPage: async ({ page }, use) => {
    await use(new OrdersPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  api: async ({ request }, use) => {
    await use(new ApiClient(request));
  },
  freshUser: async ({ api, request }, use) => {
    const email = uniqueEmail();
    const password = 'test123';
    const session = await api.createUserSession('Test User', email, password);
    await use({ ...session, password });
    await new CleanUpApi(request).deleteUserByEmail(email);
  },
  signedInUser: async ({ page, freshUser }, use) => {
    await signInBrowser(page, freshUser);
    await use(freshUser);
  },
});
export { expect } from '@playwright/test';
