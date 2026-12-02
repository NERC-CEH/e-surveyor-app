import type SQLiteDatabase from '@flumens/models/dist/Stores/SQLiteDatabase';
import { expect, test } from './fixtures';

test('installs bundled names once and refreshes only the stale list', async ({
  page,
}) => {
  await page.clock.install();
  const preloadDelay = 4_000;
  const fetched: string[] = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;

    if (path.startsWith('/assets/taxa/')) fetched.push(path);
  });

  let releasePlants!: () => void;
  const holdPlants = new Promise<void>(resolve => {
    releasePlants = resolve;
  });
  await page.route('**/assets/taxa/plants/data.json*', async route => {
    await holdPlants;
    await route.continue();
  });

  const checklists = ['beetles', 'moths', 'plants'];
  const freshLists = () =>
    page.evaluate(async () => {
      const { db } = window as typeof window & { db: SQLiteDatabase };
      return db.query({
        sql: 'SELECT cid FROM taxon_lists WHERE updated_at > 0 ORDER BY cid',
      });
    });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#welcome-page')).toBeVisible();
  await expect(page.locator('ion-loading')).toHaveCount(0);
  expect(fetched).toEqual([]);
  await page.clock.fastForward(preloadDelay);
  releasePlants();
  await expect.poll(freshLists).toEqual(checklists.map(cid => ({ cid })));
  expect(fetched.splice(0).sort()).toEqual(
    checklists.map(cid => `/assets/taxa/${cid}/data.json`)
  );

  await page.reload();
  await expect(page.locator('#welcome-page')).toBeVisible();
  await page.clock.fastForward(preloadDelay);
  expect(fetched).toEqual([]);

  const lists = await page.evaluate(async () => {
    const { db } = window as typeof window & { db: SQLiteDatabase };
    const rows = await db.query({
      sql: 'SELECT DISTINCT list_cid FROM taxa ORDER BY list_cid',
    });
    await db.query({
      sql: "UPDATE taxon_lists SET updated_at = 0 WHERE cid = 'moths'",
    });
    return rows;
  });
  expect(lists).toEqual(checklists.map(list_cid => ({ list_cid })));

  await page.reload();
  await expect(page.locator('#welcome-page')).toBeVisible();
  await page.clock.fastForward(preloadDelay);
  await expect.poll(freshLists).toEqual(checklists.map(cid => ({ cid })));
  expect(fetched).toEqual(['/assets/taxa/moths/data.json']);
});
