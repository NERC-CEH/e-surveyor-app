import type SQLiteDatabase from '@flumens/models/dist/Stores/SQLiteDatabase';
import { expect, type Locator, type Page } from '@playwright/test';

export async function openSurvey(
  page: Page,
  category: 'habitat' | 'ecosystem',
  name: string
) {
  await page
    .locator(`ion-router-link[router-link="/survey/${category}"]`)
    .click();
  await page
    .getByText(name, { exact: true })
    .locator('..')
    .getByRole('button', { name: 'Start Survey' })
    .click();
}

export async function selectSite(page: Page) {
  await page.getByText('Select location', { exact: true }).click();
  await page.getByRole('listitem').filter({ hasText: 'E2E meadow' }).click();
  await expect(
    page.locator('b').filter({ hasText: /^E2E meadow$/ })
  ).toBeVisible();
}

export async function selectSpecies(
  page: Page,
  search: string,
  result: RegExp
) {
  await page.getByRole('searchbox').fill(search);
  await page
    .locator('#suggestions ion-item')
    .filter({ hasText: result })
    .first()
    .click();
}

export async function openManualSpeciesSearch(button: Locator) {
  await button.click({ trial: true });
  const bounds = await button.boundingBox();
  if (!bounds) throw new Error('Add Species button is not visible');

  const page = button.page();
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 },
    ],
  });
  // Hold until the long-press action opens search, even on a busy test worker.
  await expect(page.getByRole('searchbox')).toBeVisible();
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await session.detach();
}

export async function waitForStoredData(
  page: Page,
  store: 'mainStore' | 'samplesStore' | 'locationsStore',
  cid: string,
  data: Record<string, unknown>
) {
  // Models debounce autosaves; wait for storage rather than sleeping before reload.
  await expect
    .poll(async () =>
      page.evaluate(
        async args => {
          const { db } = window as typeof window & { db: SQLiteDatabase };
          const table = {
            mainStore: 'main',
            samplesStore: 'samples',
            locationsStore: 'locations',
          }[args.store];
          const [row] = await db.query<{ data: string }>({
            sql: `SELECT data FROM ${table} WHERE cid = ?`,
            params: [args.cid],
          });
          return row && JSON.parse(row.data);
        },
        { store, cid }
      )
    )
    .toMatchObject(data);
}

export async function expectPending(page: Page, label: string) {
  await page.goto('/home/surveys');
  const list = page.locator('#surveys-list');
  await expect(list.getByText(label, { exact: true })).toBeVisible();
  await page.reload();
  await expect(list.getByText(label, { exact: true })).toBeVisible();
  await expect(
    list.getByRole('button', { name: 'Upload', exact: true })
  ).toBeVisible();
  await expect(list.getByText('Draft', { exact: true })).not.toBeVisible();
}
