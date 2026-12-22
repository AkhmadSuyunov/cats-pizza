# Автотесты Cat Pizza

Документация по автоматизированным тестам проекта: как запускать, как устроен код тестов и какие тест-кейсы покрыты.

## Содержание

- [Запуск](#запуск)
- [CI/CD (GitHub Actions)](#cicd-github-actions)
- [Структура](#структура)
- [Фикстуры и тестовые данные](#фикстуры-и-тестовые-данные)
- [Тест-кейсы](#тест-кейсы)
  - [Главная страница — `home.spec.ts`](#главная-страница--homespects)
  - [Модальное окно котика — `cat-modal.spec.ts`](#модальное-окно-котика--cat-modalspects)
  - [Корзина — `cart.spec.ts`](#корзина--cartspects)
  - [Авторизация — `auth.spec.ts`](#авторизация--authspects)
  - [Валидация и сессия — `auth-validation.spec.ts`](#валидация-и-сессия--auth-validationspects)
  - [Оформление заказа — `checkout.spec.ts`](#оформление-заказа--checkoutspects)
  - [Заказы — `orders.spec.ts`](#заказы--ordersspects)
  - [История заказов — `orders-history.spec.ts`](#история-заказов--orders-historyspects)
  - [API — `api.spec.ts`](#api--apispects)
  - [Юнит-тесты бэкенда — `server/app.test.mjs`](#юнит-тесты-бэкенда--serverapptestmjs)
- [Известные особенности приложения](#известные-особенности-приложения)

---

## Запуск

| Команда | Что делает |
|---|---|
| `npm test` | Все E2E- и API-тесты Playwright (Chromium) |
| `npm run test:ui` | Playwright в интерактивном UI-режиме |
| `npx playwright test tests/pom/specs/cart.spec.ts` | Один файл |
| `npx playwright test -g "Cart"` | Тесты по названию (названия тестов — на английском, как в коде) |
| `npx playwright test --repeat-each=3` | Проверка стабильности (каждый тест 3 раза) |
| `npx playwright show-report` | Открыть HTML-отчёт последнего прогона |
| `node --test server/app.test.mjs` | Юнит-тесты бэкенда (без браузера) |

Серверы поднимать вручную не нужно: Playwright сам запускает бэкенд (`npm run dev:server`, порт **3001**) и фронтенд Vite (порт **5173**). Если они уже запущены, используются существующие (кроме CI).

> **Прокси.** На машинах с корпоративным `HTTP_PROXY` запросы к `127.0.0.1` могут уходить в прокси и получать `503`. В [`playwright.config.ts`](../playwright.config.ts) `localhost`, `127.0.0.1` и `::1` автоматически добавляются в `NO_PROXY`, поэтому дополнительная настройка не нужна.

## CI/CD (GitHub Actions)

Пайплайн: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml). Прогоны: [Actions](https://github.com/AkhmadSuyunov/cats-pizza/actions). Отчёт последнего прогона в `main`: https://akhmadsuyunov.github.io/cats-pizza/

**Когда запускается:** push в любую ветку, pull request в `main`, вручную (Actions → CI → Run workflow). Новый push в ту же ветку отменяет незавершённый прогон.

| Задача | Когда | Что делает |
|---|---|---|
| `checks` — Lint, build, backend unit tests | всегда | `npx eslint tests` → `npm run build` (tsc + vite) → `node --test server/app.test.mjs` |
| `e2e` — Playwright e2e + API | всегда | В контейнере `mcr.microsoft.com/playwright:v1.60.0-noble`: `npm ci` → `npx playwright test` (setup + все спеки). Артефакты: `playwright-report` (14 дней), `test-results` с трейсами — только при падении (7 дней) |
| `publish-report` — Publish report to GitHub Pages | только push в `main`, после `e2e` | Публикует HTML-отчёт на GitHub Pages (в т.ч. если тесты упали — отчёт показывает, что именно) |

**Отличия прогона в CI от локального** (задаются переменной `CI=true`, см. [`playwright.config.ts`](../playwright.config.ts)):
- `retries: 2` — упавший тест перезапускается до 2 раз и помечается как flaky, если прошёл;
- `workers: 1` — тесты идут последовательно;
- `forbidOnly` — забытый `test.only` валит прогон;
- серверы всегда поднимаются заново (`reuseExistingServer: false`);
- база `server-data/db.json` пустая: создаётся из `server/seeds/users.json`, а `john@test.com` регистрирует setup-проект.

**Где смотреть результат:**
- статус — значок у коммита / в PR, вкладка **Actions**;
- отчёт ветки — прогон → **Artifacts** → `playwright-report` → распаковать → `npx playwright show-report <папка>`;
- трейс упавшего теста — артефакт `test-results` → `npx playwright show-trace <test>/trace.zip` (или https://trace.playwright.dev);
- отчёт `main` — GitHub Pages (ссылка выше; страница публичная).

**Сопровождение:**
- при обновлении `@playwright/test` меняйте тег образа `mcr.microsoft.com/playwright:v<версия>-noble` в `ci.yml` на ту же версию — иначе версии браузеров не совпадут;
- lint в CI проверяет только `tests/`: в `src/` есть давние ошибки `react-refresh/only-export-components`. После их исправления замените шаг на `npm run lint`;
- Pages включены с источником «GitHub Actions» (Settings → Pages);
- деплой самого приложения (Express + lowdb) пайплайн не делает.

**Локально как в CI** (на чистой базе — сохраните свою `server-data/db.json` и уберите её на время прогона):

```bash
CI=true npx playwright test
```

## Структура

```
tests/
├── setup/
│   └── auth.setup.ts         # setup-проект: вход под john@test.com, сохранение storageState
├── fixtures/
│   └── app.fixture.ts        # расширенный test: page objects, API-клиент, тестовые пользователи
└── pom/
    ├── api/
    │   ├── ApiClient.ts      # обёртка над REST API (cats, register, login, cart, orders)
    │   └── CleanUpApi.ts     # очистка данных: удаление пользователя / заказов по email
    ├── data/
    │   └── testData.ts       # тестовые пользователи, адрес, цена доп. опции, генератор email
    ├── utils/
    │   └── screenshot.ts     # attachScreenshot(): скриншот шага во вложения отчёта
    ├── pages/                # Page Object Model
    │   ├── HomePage.ts       # каталог, карточки, модальное окно котика, бейдж и шторка корзины
    │   ├── CartPage.ts       # страница /cart: количество, удаление, очистка, итог
    │   ├── AuthModal.ts      # вход, регистрация, выход, ошибки формы
    │   ├── CheckoutPage.ts   # адрес доставки, способ оплаты, подтверждение
    │   └── OrdersPage.ts     # страница /orders: список заказов, пустое состояние
    └── specs/                # тестовые сценарии
```

Принципы:
- Тесты работают только через page objects и не обращаются к локаторам напрямую (кроме редких точечных проверок).
- Локаторы — прежде всего `data-testId`, затем роли и подписи (`getByRole`, `getByLabel`).
- Цены в проверках не хардкодятся: они считываются с карточки котика, поэтому тесты не ломаются при изменении цен.
- Каждый тест создаёт свои данные и удаляет их, поэтому тесты независимы и выполняются параллельно.

Скриншоты (смотреть в HTML-отчёте: `npx playwright show-report` → тест → Attachments):
- в конце каждого UI-теста автоматически снимается вся страница (`screenshot: { mode: 'on', fullPage: true }` в `playwright.config.ts`), для API-тестов скриншотов нет;
- на ключевых проверках page objects (каталог, итог корзины, сводка и подтверждение заказа, ошибки форм, вход, «Мои заказы») — именованные скриншоты через `attachScreenshot()`;
- для упавших тестов дополнительно сохраняется трейс (`trace: 'retain-on-failure'`).

## Фикстуры и тестовые данные

Все спеки импортируют `test` и `expect` из [`fixtures/app.fixture.ts`](fixtures/app.fixture.ts).

| Фикстура / опция | Назначение |
|---|---|
| `homePage`, `cartPage`, `authPage`, `checkoutPage`, `ordersPage` | Экземпляры page objects для текущей страницы |
| `api` | `ApiClient` для прямых запросов к бэкенду (через `baseURL`) |
| `freshUser` | Новый пользователь, созданный через API (`/api/register` + `/api/login`). Возвращает `{ token, user, password }`. **После теста удаляется** вместе с заказами |
| `signedInUser` | То же, что `freshUser`, но браузер уже авторизован: токен кладётся в `localStorage['auth']` до загрузки страницы |
| `test.use({ signedIn: true })` | Опция для `describe`-блока: каждый тест блока автоматически выполняется под новым авторизованным пользователем |
| `test.use({ storageState: AUTH_FILE })` | Сохранённая сессия `john@test.com` из setup-проекта (см. ниже) |

### Setup-проект авторизации

В [`playwright.config.ts`](../playwright.config.ts) есть проект `setup` (файл [`setup/auth.setup.ts`](setup/auth.setup.ts), тест `authenticate as existing user`). Проект `chromium` зависит от него (`dependencies: ['setup']`), поэтому setup выполняется первым при каждом прогоне:

1. Открывает главную, входит под `testUsers.existing` через окно авторизации, проверяет кнопку «Выйти».
2. Сохраняет состояние браузера (`localStorage['auth']` с токеном и cookies) в `playwright/.auth/user.json`. Путь — константа `AUTH_FILE` в `testData.ts`; файл в `.gitignore`.

По умолчанию тесты гостевые. Чтобы `describe`-блок стартовал уже авторизованным под `john@test.com`, добавьте `test.use({ storageState: AUTH_FILE })`. Так сделан `ORD-02`. Сессия общая для всех таких тестов (общая корзина и заказы), поэтому используйте её в последовательных (`serial`) блоках. Для независимых параллельных тестов — `test.use({ signedIn: true })`.

Тестовые данные ([`pom/data/testData.ts`](pom/data/testData.ts)):

| Константа | Значение |
|---|---|
| `testUsers.existing` | `john@test.com` / `test123` — постоянный пользователь в `server-data/db.json` (используется в `auth.spec.ts` и `orders.spec.ts`) |
| `testAddress` | Город `Test city`, улица `Test street`, дом `1`, квартира `1`, комментарий `Test comment` |
| `EXTRA_PRICE` | `500` — цена каждой дополнительной опции котика |
| `uniqueEmail()` | Уникальный email вида `autotest-<время>-<случайная строка>@test.com` |

---

## Тест-кейсы

Обозначения: **Гость** — неавторизованный пользователь; **Новый пользователь** — создаётся фикстурой и удаляется после теста.

### Главная страница — `home.spec.ts`

| ID | Тест-кейс | Шаги | Ожидаемый результат |
|---|---|---|---|
| HOME-01 | `Catalog opens and shows cards` | 1. Открыть `/` | URL — `/`, виден заголовок «Заказ котиков», отображается 9 карточек котиков |
| HOME-02 | `Guest adds first cat to cart and sees badge count` | 1. Открыть `/` 2. «Добавить в корзину» у первой карточки 3. Подтвердить в модальном окне | Кнопка корзины в шапке содержит `(1)` |
| HOME-03 | `Guest opens cart and navigates to cart page` | 1. Добавить котика 2. Открыть шторку корзины 3. «Перейти к оформлению» | URL — `/cart`, виден заголовок «Корзина» |

### Модальное окно котика — `cat-modal.spec.ts`

Предусловие для всех тестов: открыта главная страница, пользователь — гость.

| ID | Тест-кейс | Шаги | Ожидаемый результат |
|---|---|---|---|
| MODAL-01 | `opens with cat name, base price and default options` | 1. Нажать «Добавить в корзину» у первой карточки | Заголовок окна = имя котика; выбраны «Средняя» шерсть и «Игровой» характер; ни одна доп. опция не отмечена; «Итого» = цене с карточки |
| MODAL-02 | `each extra option adds 500 to total, unchecking removes it` | 1. Открыть окно 2. Отметить «Игрушка» 3. Отметить «Когтеточка», «Лежанка», «Страховка на год» 4. Снять «Игрушка» | Итого: цена + 500 → цена + 2000 → цена + 1500 |
| MODAL-03 | `fur type and activity do not change the price` | 1. Открыть окно 2. Выбрать «Длинная» и «Супер-активный» | «Итого» = базовая цена |
| MODAL-04 | `Cancel closes modal without adding to cart` | 1. Открыть окно 2. Нажать «Отмена» | Окно закрыто, кнопка корзины — «Корзина» без счётчика |
| MODAL-05 | `Escape closes modal without adding to cart` | 1. Открыть окно 2. Нажать `Esc` | Окно закрыто, корзина пуста |
| MODAL-06 | `chosen options and price are carried to the cart` | 1. Открыть окно 2. Выбрать «Короткая», «Спокойный», «Игрушка», «Лежанка» 3. Добавить 4. Открыть `/cart` | Бейдж `(1)`; в корзине одна позиция с «Шерсть: Короткая», «Активность: Спокойный», «Дополнительно: Игрушка, Лежанка»; итог = цена + 1000 |

### Корзина — `cart.spec.ts`

Все тесты выполняются от имени гостя (корзина привязана к cookie `guestSessionId`).

| ID | Тест-кейс | Шаги | Ожидаемый результат |
|---|---|---|---|
| CART-01 | `empty cart drawer shows empty message` | 1. Открыть `/` 2. Открыть корзину | Бейдж без счётчика; в шторке «Корзина пуста» |
| CART-02 | `empty cart page shows empty message` | 1. Открыть `/cart` | Текст «Корзина пуста. Добавьте котика с главной страницы.», позиций нет |
| CART-03 | `adding the same cat with same options increases quantity` | 1. Добавить первого котика 2. Добавить его же с теми же опциями 3. Открыть `/cart` | Бейдж `(2)`; одна позиция с количеством 2; итог = цена × 2 |
| CART-04 | `two different cats are separate lines and total is their sum` | 1. Добавить котиков 1 и 2 2. Открыть `/cart` | Бейдж `(2)`; 2 позиции; итог = цена₁ + цена₂ |
| CART-05 | `+ and − change quantity, total and badge; quantity never below 1` | 1. Добавить котика, открыть `/cart` 2. «+» дважды 3. «−» трижды | После «+»: количество 3, итог = цена × 3, бейдж `(3)`. После «−»: 2 → 1 → остаётся 1, итог = цена |
| CART-06 | `quantity can be typed into the input` | 1. Добавить котика, открыть `/cart` 2. Ввести `5` в поле количества | Количество 5, итог = цена × 5, бейдж `(5)` |
| CART-07 | `remove item empties the cart` | 1. Добавить котика, открыть `/cart` 2. «Удалить» | Пустое состояние корзины, бейдж без счётчика |
| CART-08 | `clear cart removes all items` | 1. Добавить двух котиков, открыть `/cart` 2. «Очистить корзину» | Пустое состояние корзины, бейдж без счётчика |
| CART-09 | `cart drawer shows item and total` | 1. Добавить котика 2. Открыть шторку | Название позиции = имя котика; «Итого» = цена |
| CART-10 | `guest cart persists after page reload` | 1. Добавить котика 2. Перезагрузить страницу 3. Открыть `/cart` | Бейдж `(1)`; в корзине 1 позиция (корзина хранится на сервере) |
| CART-11 | `guest carts are isolated between browser sessions` | 1. Добавить котика 2. Открыть сайт в новом контексте браузера (другие cookies) | Во втором контексте корзина пуста |

### Авторизация — `auth.spec.ts`

| ID | Тест-кейс | Шаги | Ожидаемый результат |
|---|---|---|---|
| AUTH-01 | `Sign in` | 1. Открыть `/` 2. «Войти» 3. Ввести `john@test.com` / `test123` 4. Отправить | Появилась кнопка «Выйти» |
| AUTH-02 | `Sign up` | 1. Открыть `/` 2. «Войти» → вкладка «Регистрация» 3. Заполнить имя, уникальный email, пароль и повтор 4. Отправить | Пользователь сразу авторизован (кнопка «Выйти»). После тестов пользователь удаляется через API (`afterAll`) |

### Валидация и сессия — `auth-validation.spec.ts`

| ID | Тест-кейс | Шаги | Ожидаемый результат |
|---|---|---|---|
| AUTHV-01 | `sign in with wrong password shows error` | 1. Войти под новым пользователем с паролем `wrong-password` | Ошибка «Неверный email или пароль»; окно «Авторизация» остаётся открытым |
| AUTHV-02 | `sign in with unknown email shows error` | 1. Войти с уникальным email | Ошибка «Неверный email или пароль» |
| AUTHV-03 | `sign in with empty fields shows error` | 1. Открыть окно входа 2. Сразу нажать «Войти» | Ошибка «Введите email и пароль.» |
| AUTHV-04 | `sign up with mismatched passwords shows error` | 1. Регистрация: пароль `pass1`, повтор `pass2` | Ошибка «Пароли не совпадают.»; окно открыто |
| AUTHV-05 | `sign up without name shows error` | 1. Регистрация с пустым именем | Ошибка «Введите имя.» |
| AUTHV-06 | `sign up with already registered email shows error` | 1. Регистрация с email нового пользователя | Ошибка «Пользователь с таким email уже существует» |
| AUTHV-07 | `Escape closes the auth modal` | 1. Открыть окно 2. Нажать `Esc` | Окно закрыто, пользователь не авторизован |
| AUTHV-08 | `session persists after reload, sign out logs user out` | 1. Войти под новым пользователем 2. Перезагрузить 3. «Выйти» 4. Перезагрузить | После шага 2 — авторизован; после шагов 3 и 4 — не авторизован (кнопка «Войти») |
| AUTHV-09 | `newly registered user can sign out and sign in again` | 1. Зарегистрироваться через UI 2. «Выйти» 3. Войти с теми же данными | Пользователь снова авторизован. Пользователь удаляется в `finally` |

### Оформление заказа — `checkout.spec.ts`

| ID | Тест-кейс | Предусловие | Шаги | Ожидаемый результат |
|---|---|---|---|---|
| CHK-01 | `guest clicking "make order" is asked to sign in` | Гость | 1. Добавить котика 2. `/cart` → «Оформить заказ» | Открывается окно «Авторизация» |
| CHK-02 | `guest cart is merged into user cart after sign in at checkout` | Гость + новый пользователь | 1. Добавить котика 2. Перейти к оформлению 3. Войти в открывшемся окне | Окно оформления: «Котиков в заказе: 1», сумма = цена; бейдж `(1)` |
| CHK-03 | `summary shows items count and total` | Авторизован | 1. Добавить котиков 1 и 2 2. Перейти к оформлению | «Котиков в заказе: 2», сумма = цена₁ + цена₂ |
| CHK-04 | `required field "city" is validated` | Авторизован | 1. Заполнить адрес без города 2. «Подтвердить заказ» | Ошибка «Пожалуйста, заполните обязательные поля адреса.» |
| CHK-05 | `required field "street" is validated` | Авторизован | То же без улицы | Та же ошибка |
| CHK-06 | `required field "house" is validated` | Авторизован | То же без номера дома | Та же ошибка |
| CHK-07 | `whitespace-only address is rejected` | Авторизован | 1. Город, улица, дом = пробелы 2. Подтвердить | Та же ошибка |
| CHK-08 | `confirmation shows address and card payment; cart is cleared` | Авторизован | 1. Добавить котика 2. Заполнить `testAddress` 3. Подтвердить 4. «Закрыть» | Заголовок «Заказ оформлен»; текст «Test city, Test street, дом 1, кв. 1» и «Способ оплаты: Онлайн-картой.»; после закрытия корзина пуста |
| CHK-09 | `cash payment without apartment is shown in confirmation` | Авторизован | 1. Адрес: Tashkent, Amir Temur, дом 5 2. «Наличными курьеру» 3. Подтвердить | Текст «Tashkent, Amir Temur, дом 5.» и «Способ оплаты: Наличными курьеру.»; «кв.» отсутствует |

### Заказы — `orders.spec.ts`

Сценарии выполняются **последовательно** (`serial`), так как используют общего пользователя `john@test.com`. После каждого теста его заказы удаляются через API.

| ID | Тест-кейс | Шаги | Ожидаемый результат |
|---|---|---|---|
| ORD-01 | `Make order with login in checkout` | 1. Гостем добавить котика 2. Перейти к оформлению 3. Войти как `john@test.com` 4. Заполнить адрес, подтвердить, закрыть 5. «Мои заказы» | В списке заказов есть заказ |
| ORD-02 | `with saved session › Make order after login` | 1. Открыть `/` с сохранённой сессией `john@test.com` (setup-проект) — пользователь уже авторизован 2. Добавить котика 3. Оформить заказ 4. «Мои заказы» | В списке заказов есть заказ |

### История заказов — `orders-history.spec.ts`

| ID | Тест-кейс | Предусловие | Шаги | Ожидаемый результат |
|---|---|---|---|---|
| HIST-01 | `Orders history › guest with no orders sees empty state` | Гость | 1. Открыть `/orders` | «Заказов пока нет.» |
| HIST-02 | `new user with no orders sees empty state` | Авторизован | 1. Открыть `/orders` | «Заказов пока нет.» |
| HIST-03 | `order shows correct items, quantity and total` | Авторизован | 1. Добавить первого котика с опцией «Игрушка» 2. В корзине «+» (количество 2) 3. Оформить заказ 4. «Мои заказы» | 1 заказ; сумма = (цена + 500) × 2; строка «<имя> × 2 — <цена + 500> ₽» |
| HIST-04 | `multiple orders are all listed` | Авторизован | 1. Дважды оформить заказ (котики 1 и 2) 2. «Мои заказы» | В списке 2 заказа |
| HIST-05 | `user's orders are not visible to a guest` | Авторизован | 1. Оформить заказ 2. «Мои заказы» — 1 заказ 3. «Выйти» | На странице заказов — «Заказов пока нет.» |

### API — `api.spec.ts`

Запросы выполняются напрямую, без браузера, через прокси Vite (`/api/...`).

| ID | Тест-кейс | Запрос | Ожидаемый результат |
|---|---|---|---|
| API-01 | `GET /api/cats returns 9 cats with required fields` | `GET /api/cats` | `200`; 9 элементов; у каждого есть `id`, `name`, `price` (число), `description`, `imageUrl` вида `/static/...` |
| API-02 | `cat images are served` | `GET <imageUrl первого котика>` | `200`, `Content-Type: image/*` |
| API-03 | `POST /api/register validates required fields` | `POST /api/register` без `name`, без `email`, без `password` | `400` в каждом случае |
| API-04 | `POST /api/register rejects duplicate email` | `POST /api/register` с email существующего пользователя | `400`, сообщение «Пользователь с таким email уже существует» |
| API-05 | `POST /api/login returns token and does not leak password` | `POST /api/login` с верными данными | `200`; `token` начинается с `token-`; в `user` нет поля `password` |
| API-06 | `POST /api/login returns 400 without credentials, 401 with wrong ones` | `POST /api/login` с `{}`; затем с неверным паролем | `400`; затем `401` |
| API-07 | `POST /api/orders with empty cart returns 400` | `POST /api/orders` (авторизован, корзина пуста) | `400` |
| API-08 | `POST /api/cart/items validates item shape` | `POST /api/cart/items` без `price` | `400` |
| API-09 | `user cart is stored on server and returned by GET /api/cart` | `POST /api/cart/items` дважды с одним товаром, затем `GET /api/cart` | `201` на каждое добавление; в корзине 1 позиция `cat-1` с `quantity: 2` |

### Юнит-тесты бэкенда — `server/app.test.mjs`

Запуск: `node --test server/app.test.mjs`. Каждый тест работает со своей временной папкой данных и не затрагивает `server-data/`.

| ID | Тест-кейс | Ожидаемый результат |
|---|---|---|
| UNIT-01 | `guest carts are isolated by guest session cookie` | Разные `guestSessionId` видят разные корзины |
| UNIT-02 | `empty db is initialized from committed users seed` | После старта в БД есть пользователи из seed-файла |
| UNIT-03 | `auth sessions and carts survive server restart with the same data dir` | После перезапуска с той же папкой данных токен действителен, корзина сохранена |

---

## Известные особенности приложения

Поведение, обнаруженное при написании тестов. Тесты учитывают его, но в коде приложения оно не исправлено:

1. **Окно авторизации запоминает последнюю вкладку.** После регистрации и выхода окно снова открывается на вкладке «Регистрация». Поэтому `AuthModal.singIn()` явно переключается на «Вход».
2. **Гонка при параллельном добавлении в корзину.** `POST /api/cart/items` читает и сохраняет корзину двумя отдельными операциями, поэтому два одновременных запроса могут потерять один товар. Тесты ждут обновления бейджа после каждого добавления.
3. **Один котик с разными опциями.** Позиции имеют одинаковый `id`, поэтому изменение количества или удаление затрагивает обе позиции сразу.
4. **Блокировка `db.json` в Windows.** Атомарная запись lowdb могла падать с `EPERM`, и сервер аварийно завершался. Исправлено: запись повторяется при `EPERM`/`EBUSY`/`EACCES`, а Vite не следит за папкой `server-data/`.
5. **Гонка гостевой сессии при загрузке страницы.** Cookie `guestSessionId` выдаётся ответом на `GET /api/cart`, а в dev (React StrictMode) таких запросов без cookie уходит два, и это две разные гостевые сессии. Если добавить товар до прихода ответов, товар попадает в одну гостевую корзину, а cookie остаётся от другой, и корзина «теряет» товар. В тестах `HomePage.open()` и `CartPage.open()` ждут завершения стартовых запросов (`networkidle`).
