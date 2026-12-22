import { test, type Page } from '@playwright/test';

/**
 * Скриншот на ключевом шаге сценария: прикладывается к текущему тесту
 * и виден в HTML-отчёте (npx playwright show-report) во вкладке Attachments.
 */
export async function attachScreenshot(page: Page, name: string) {
  await test.step(`Скриншот: ${name}`, async () => {
    await test.info().attach(name, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
}
