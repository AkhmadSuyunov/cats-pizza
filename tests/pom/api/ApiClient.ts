import type { APIRequestContext } from '@playwright/test';

export type AuthSession = {
  token: string;
  user: { id: string; name: string; email: string };
};

/** Thin wrapper over the backend API (goes through the Vite proxy via baseURL). */
export class ApiClient {
  constructor(private request: APIRequestContext) {
    this.request = request;
  }

  getCats() {
    return this.request.get('/api/cats');
  }

  register(data: { name?: string; email?: string; password?: string }) {
    return this.request.post('/api/register', { data });
  }

  login(data: { email?: string; password?: string }) {
    return this.request.post('/api/login', { data });
  }

  createOrder(data: object, token?: string) {
    return this.request.post('/api/orders', {
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  getCart(token?: string) {
    return this.request.get('/api/cart', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  addCartItem(item: object, token?: string) {
    return this.request.post('/api/cart/items', {
      data: item,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  /** Registers a new user and logs in, returning the session. */
  async createUserSession(name: string, email: string, password: string): Promise<AuthSession> {
    const reg = await this.register({ name, email, password });
    if (!reg.ok()) throw new Error(`register failed: ${reg.status()} ${await reg.text()}`);
    const res = await this.login({ email, password });
    if (!res.ok()) throw new Error(`login failed: ${res.status()} ${await res.text()}`);
    return (await res.json()) as AuthSession;
  }
}
