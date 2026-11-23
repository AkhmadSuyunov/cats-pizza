import { test, expect } from '../../fixtures/app.fixture';
import { uniqueEmail } from '../data/testData';

test.describe('API', () => {
  test('GET /api/cats returns 9 cats with required fields', async ({ api }) => {
    const res = await api.getCats();
    expect(res.status()).toBe(200);
    const cats = await res.json();
    expect(cats).toHaveLength(9);
    for (const cat of cats) {
      expect(cat).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: expect.any(String),
          price: expect.any(Number),
          description: expect.any(String),
          imageUrl: expect.stringMatching(/^\/static\//),
        }),
      );
    }
  });

  test('cat images are served', async ({ api, request }) => {
    const [cat] = await (await api.getCats()).json();
    const img = await request.get(cat.imageUrl);
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toContain('image/');
  });

  test('POST /api/register validates required fields', async ({ api }) => {
    for (const data of [
      { email: uniqueEmail(), password: 'x' },
      { name: 'A', password: 'x' },
      { name: 'A', email: uniqueEmail() },
    ]) {
      const res = await api.register(data);
      expect(res.status(), JSON.stringify(data)).toBe(400);
    }
  });

  test('POST /api/register rejects duplicate email', async ({ api, freshUser }) => {
    const res = await api.register({ name: 'Dup', email: freshUser.user.email, password: 'x' });
    expect(res.status()).toBe(400);
    expect((await res.json()).message).toBe('Пользователь с таким email уже существует');
  });

  test('POST /api/login returns token and does not leak password', async ({ api, freshUser }) => {
    const res = await api.login({ email: freshUser.user.email, password: freshUser.password });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token).toMatch(/^token-/);
    expect(body.user).not.toHaveProperty('password');
  });

  test('POST /api/login returns 400 without credentials, 401 with wrong ones', async ({
    api,
    freshUser,
  }) => {
    expect((await api.login({})).status()).toBe(400);
    expect(
      (await api.login({ email: freshUser.user.email, password: 'wrong' })).status(),
    ).toBe(401);
  });

  test('POST /api/orders with empty cart returns 400', async ({ api, freshUser }) => {
    const res = await api.createOrder({ customer: { city: 'x' } }, freshUser.token);
    expect(res.status()).toBe(400);
  });

  test('POST /api/cart/items validates item shape', async ({ api, freshUser }) => {
    const res = await api.addCartItem({ id: 'cat-1', name: 'x' }, freshUser.token);
    expect(res.status()).toBe(400);
  });

  test('user cart is stored on server and returned by GET /api/cart', async ({
    api,
    freshUser,
  }) => {
    const item = { id: 'cat-1', name: 'Маргарита', basePrice: 3500, price: 3500 };
    expect((await api.addCartItem(item, freshUser.token)).status()).toBe(201);
    expect((await api.addCartItem(item, freshUser.token)).status()).toBe(201);

    const { items } = await (await api.getCart(freshUser.token)).json();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id: 'cat-1', quantity: 2 });
  });
});
