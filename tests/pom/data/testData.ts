/** Состояние авторизованного браузера, которое сохраняет tests/setup/auth.setup.ts. */
export const AUTH_FILE = 'playwright/.auth/user.json';

export const testUsers = {
  existing: { email: 'john@test.com', password: 'test123' },
};

export const testAddress = {
  city: 'Test city',
  street: 'Test street',
  house: '1',
  apartment: '1',
  comment: 'Test comment',
};

export const EXTRA_PRICE = 500;

export const uniqueEmail = () =>
  `autotest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;
