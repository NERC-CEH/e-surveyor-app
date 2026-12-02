import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import {
  openManualSpeciesSearch,
  openSurvey,
  selectSpecies,
  selectSite,
  waitForStoredData,
} from './utils';

async function addTrap(page: Page, expectTips = true) {
  await page
    .locator('#survey-moth-home')
    .getByRole('button', { name: 'Add trap', exact: true })
    .click();
  const trap = page.locator('#survey-moth-trap');
  await expect(trap).toBeVisible();
  await expect(
    trap.getByRole('button', { name: 'Finish', exact: true })
  ).toBeVisible();
  const tips = page.locator('ion-modal[aria-label="Recording tips"]');

  if (expectTips) {
    await expect(tips).toBeVisible();
    await tips
      .getByRole('button', { name: 'Close recording tips', exact: true })
      .click();
  }

  await expect(tips).toBeHidden();
  return trap;
}

async function enterTrapDate(page: Page) {
  await page
    .locator('#survey-moth-trap')
    .getByRole('button', { name: /^\d{2}\/\d{2}\/\d{2}$/ })
    .click();
  await expect(page.locator('ion-datetime')).toBeVisible();
  await page.keyboard.press('Escape');
}

test('uses one videos route before and during a moth survey', async ({
  homePage,
}) => {
  await homePage
    .locator('ion-router-link[router-link="/survey/ecosystem"]')
    .click();
  await homePage
    .getByText('New to moth trapping? Watch the 4 how-to videos', {
      exact: true,
    })
    .click();

  const videos = homePage.locator('#moth-videos');
  await expect(homePage).toHaveURL(/\/survey\/ecosystem\/moth\/videos$/);
  await expect(videos).toBeVisible();
  await videos
    .getByRole('button', { name: 'Start survey', exact: true })
    .click();

  const survey = homePage.locator('#survey-moth-home');
  await expect(survey).toBeVisible();
  const surveyURL = homePage.url();

  await survey.getByRole('button', { name: 'Add trap', exact: true }).click();
  await expect(homePage.locator('#survey-moth-trap')).toBeVisible();
  const trapURL = homePage.url();
  const tips = homePage.locator('ion-modal[aria-label="Recording tips"]');
  await tips.getByRole('button', { name: 'Close recording tips' }).click();
  await expect(homePage).toHaveURL(trapURL);
  await expect(tips).toBeHidden();
  await homePage
    .locator('#survey-moth-trap')
    .getByRole('button', { name: 'Back', exact: true })
    .click();
  await expect(homePage).toHaveURL(surveyURL);

  await survey.getByRole('button', { name: 'Help and how-to videos' }).click();
  await expect(homePage).toHaveURL(/\/survey\/ecosystem\/moth\/videos$/);
  await expect(videos).toBeVisible();
  await videos.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(homePage).toHaveURL(surveyURL);
  await expect(
    survey.getByRole('button', { name: 'Add trap', exact: true })
  ).toBeVisible();
});

test('shows recording tips automatically only once across app sessions', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  const tips = homePage.locator('ion-modal[aria-label="Recording tips"]');
  await expect(tips).toBeHidden();

  const trap = await addTrap(homePage);
  const trapURL = homePage.url();
  const surveyURL = trapURL.split('/trap/')[0];
  const sampleId = surveyURL.split('/').pop()!;
  await trap.getByRole('button', { name: 'Back', exact: true }).click();
  await homePage
    .locator('#survey-moth-home')
    .getByRole('link', { name: /Trap #1/ })
    .click();
  await expect(trap).toBeVisible();
  await expect(tips).toBeHidden();

  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    samples: [expect.anything()],
  });
  await waitForStoredData(homePage, 'mainStore', 'app', {
    showMothRecordingTips: false,
  });
  await homePage.reload();
  await expect(trap).toBeVisible();
  await expect(tips).toBeHidden();
  await trap
    .getByRole('button', { name: 'Tips and tricks', exact: true })
    .click();
  await expect(tips).toBeVisible();
  await tips.getByText('Adding a photo', { exact: true }).click();
  await expect(
    tips.getByText('Tap to take a photo. Long press to search for a species.')
  ).toBeVisible();
  await tips
    .getByRole('button', { name: 'Close recording tips', exact: true })
    .click();
  await expect(tips).toBeHidden();
});

test('offers three light types and saves the trap selection', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  const trap = await addTrap(homePage);
  const surveyURL = homePage.url().split('/trap/')[0];
  const sampleId = surveyURL.split('/').pop()!;
  const lightType = trap.getByRole('button', { name: /Light type/ });

  await lightType.click();
  await expect(homePage.getByRole('option')).toHaveText([
    'MV light',
    'LED light',
    'Actinic light',
  ]);
  await homePage.getByRole('option', { name: 'LED light' }).click();
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    samples: [
      expect.objectContaining({
        metadata: expect.objectContaining({ trapLightType: 'led' }),
      }),
    ],
  });

  await homePage.reload();
  await expect(lightType).toContainText('LED light');
});

test('shows a correctly themed inert Add species button in the recording tips', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await homePage
    .locator('#survey-moth-home')
    .getByRole('button', { name: 'Add trap', exact: true })
    .click();

  const tips = homePage.locator('ion-modal[aria-label="Recording tips"]');
  await tips.getByText('Adding a photo', { exact: true }).click();

  const realButton = homePage.locator('#survey-moth-trap').getByRole('button', {
    name: 'Add species',
    exact: true,
    includeHidden: true,
  });
  const expectedColor = await realButton.evaluate(
    button => getComputedStyle(button).backgroundColor
  );
  const demoButton = tips.getByRole('button', {
    name: 'Add species',
    exact: true,
  });
  await expect(demoButton).toHaveCSS('background-color', expectedColor);
  await demoButton.click();
  await expect(tips).toBeVisible();
});

test('does not repeat recording tips for another trap in the same survey', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  const trap = await addTrap(homePage);
  await trap.getByRole('button', { name: 'Back', exact: true }).click();
  await addTrap(homePage, false);
});

test('covers scrolling content with the header before the first 50 pixels', async ({
  homePage,
}) => {
  await homePage.setViewportSize({ width: 393, height: 400 });
  await openSurvey(homePage, 'ecosystem', 'Moths');
  const survey = homePage.locator('#survey-moth-home');
  const header = survey.locator('ion-header');
  const toolbar = header.locator('ion-toolbar');

  await expect(header).not.toHaveClass(/header-scrolled/);

  for (const scrollTop of [25, 75]) {
    await survey
      .locator('ion-content')
      .evaluate(
        (content: HTMLIonContentElement, top) =>
          content.scrollToPoint(0, top, 0),
        scrollTop
      );
    await expect(header).toHaveClass(/header-scrolled/);
    await expect(toolbar).toHaveCSS('--background', /linear-gradient/);
  }

  await survey
    .locator('ion-content')
    .evaluate((content: HTMLIonContentElement) => content.scrollToTop(0));
  await expect(header).not.toHaveClass(/header-scrolled/);
  await expect(toolbar).toHaveCSS('--background', 'transparent');
});

test('requires photos for manually selected moths before finishing', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await selectSite(homePage);
  const sampleId = homePage.url().split('/').pop()!;
  const trap = await addTrap(homePage);
  await enterTrapDate(homePage);
  await homePage.context().setOffline(true);
  const addSpecies = trap.getByRole('button', {
    name: 'Add species',
    exact: true,
  });

  await openManualSpeciesSearch(addSpecies);
  await expect(homePage.locator('#moth-taxon-search')).toBeVisible();
  await homePage
    .locator('#moth-taxon-search')
    .getByRole('button', { name: 'Back', exact: true })
    .click();
  await expect(
    trap.getByText('Your species list is empty.', { exact: false })
  ).toBeVisible();

  for (const scientificName of ['Noctua pronuba', 'Noctua comes']) {
    await openManualSpeciesSearch(addSpecies);
    await selectSpecies(homePage, 'Noctua', new RegExp(scientificName));
    await expect(trap.getByText(scientificName, { exact: true })).toBeVisible();
  }

  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    samples: [
      expect.objectContaining({
        occurrences: [
          expect.objectContaining({
            data: expect.objectContaining({
              taxon: expect.objectContaining({
                warehouseId: 77493,
                machineInvolvement: 1,
              }),
            }),
            media: [],
          }),
          expect.objectContaining({
            data: expect.objectContaining({
              taxon: expect.objectContaining({
                warehouseId: 400305,
                machineInvolvement: 1,
              }),
            }),
            media: [],
          }),
        ],
      }),
    ],
  });
  await trap.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(
    homePage.getByRole('alertdialog', { name: 'Trap incomplete' })
  ).toContainText('Please add at least one photo of the moth.');
  await expect(homePage.locator('#survey-moth-report')).toHaveCount(0);
});

test('requires a site before finishing moth recording', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await homePage.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(homePage.getByRole('alertdialog')).toContainText(
    'Site is missing'
  );
});

test('requires at least one trap before finishing moth recording', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await selectSite(homePage);
  await homePage.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(homePage.getByRole('alertdialog')).toContainText(
    'Please add at least one trap'
  );
});

test('stores multiple trap photos separately from species records', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await expect(homePage.locator('#survey-moth-home')).toBeVisible();
  const sampleId = homePage.url().split('/').pop()!;
  const trap = await addTrap(homePage);
  await expect(
    trap.locator('.list-divider').filter({ hasText: 'Photo' })
  ).toBeVisible();
  await trap.locator('.photo-picker').getByRole('button').click();

  const chooser = homePage.waitForEvent('filechooser');
  await homePage.getByRole('button', { name: 'Gallery', exact: true }).click();
  await (
    await chooser
  ).setFiles([
    'src/Info/OnboardingScreensRequired/Components/images/first.jpg',
    'src/Info/OnboardingScreensRequired/Components/images/second.jpg',
  ]);

  const photos = trap.locator('.photo-picker .img img');
  await expect(photos).toHaveCount(2);
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    samples: [
      expect.objectContaining({
        media: [expect.anything(), expect.anything()],
        occurrences: [],
      }),
    ],
  });

  await homePage.reload();
  await expect(photos).toHaveCount(2);
});

test('defaults the trap date to yesterday and the survey date to today', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await selectSite(homePage);
  const survey = homePage.locator('#survey-moth-home');
  const sampleId = homePage.url().split('/').pop()!;
  const { today, yesterday } = await homePage.evaluate(() => {
    const format = new Intl.DateTimeFormat('lt-LT', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const date = new Date();
    const today = format.format(date);
    date.setDate(date.getDate() - 1);
    return { today, yesterday: format.format(date) };
  });
  await expect(survey.getByText('Date', { exact: true })).toHaveCount(0);

  const trap = await addTrap(homePage);
  await expect(trap.getByText('Date', { exact: true })).toBeVisible();
  await enterTrapDate(homePage);
  await trap.getByRole('button', { name: 'Back', exact: true }).click();
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    data: expect.not.objectContaining({ surveyEndTime: expect.anything() }),
    samples: [
      expect.objectContaining({
        data: expect.not.objectContaining({ surveyEndTime: expect.anything() }),
      }),
    ],
  });
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    data: { date: today },
    samples: [
      expect.objectContaining({
        data: expect.objectContaining({ date: yesterday }),
      }),
    ],
  });
});

test('finishes moth traps and saves the survey without uploading', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  const survey = homePage.locator('#survey-moth-home');
  await expect(
    survey.getByRole('button', { name: 'Habitat', exact: true })
  ).toHaveCount(0);
  await expect(survey.getByText('Location', { exact: true })).toHaveCount(0);
  await selectSite(homePage);

  const surveyURL = homePage.url();
  const sampleId = surveyURL.split('/').pop()!;
  const trap = await addTrap(homePage);
  const trapURL = homePage.url();
  await enterTrapDate(homePage);
  await expect(
    trap.locator('.list-divider').filter({ hasText: 'Photo' })
  ).toBeVisible();
  await expect(
    trap.getByRole('button', { name: 'Add species', exact: true })
  ).toBeVisible();
  await expect(trap.getByRole('link', { name: /Location/ })).not.toContainText(
    'No location'
  );
  await trap.getByRole('link', { name: 'Comment', exact: true }).click();
  const comment = homePage.locator('#attr-page-comment');
  await comment.getByRole('textbox').fill('First moth trap');
  await comment.getByRole('button', { name: 'Back', exact: true }).click();
  const emptyTrap = homePage.getByRole('switch', { name: 'No moths caught' });
  await trap.locator('label').filter({ has: emptyTrap }).click();
  await trap.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(survey.getByRole('link', { name: /Trap #1/ })).toBeVisible();

  const secondTrap = await addTrap(homePage, false);
  await enterTrapDate(homePage);
  await expect(secondTrap.getByText('Trap #2', { exact: true })).toBeVisible();
  await expect(
    secondTrap.getByRole('link', { name: /Location/ })
  ).not.toContainText('No location');
  await expect(
    secondTrap.getByText('First moth trap', { exact: true })
  ).toHaveCount(0);
  await secondTrap.locator('label').filter({ has: emptyTrap }).click();
  await secondTrap.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(survey.getByRole('link', { name: /Trap #2/ })).toBeVisible();

  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    data: {
      locationId: '1',
      enteredSref: '51.5074, -0.1278',
      enteredSrefSystem: '4326',
    },
    samples: [
      expect.objectContaining({
        metadata: expect.objectContaining({ saved: true, nothingCaught: true }),
        data: expect.objectContaining({
          comment: 'First moth trap',
          location: expect.objectContaining({
            latitude: 51.5074,
            longitude: -0.1278,
          }),
        }),
      }),
      expect.objectContaining({
        metadata: expect.objectContaining({ saved: true, nothingCaught: true }),
        occurrences: [],
      }),
    ],
  });
  await survey.getByRole('button', { name: 'Finish', exact: true }).click();
  const confirmation = homePage.getByRole('alertdialog');
  await expect(confirmation).toContainText(
    'Your report will appear after it has uploaded.'
  );
  await confirmation
    .getByRole('button', { name: 'Not yet', exact: true })
    .click();
  await expect(homePage).toHaveURL(/\/home\/surveys\?segment=pending$/);
  await expect(homePage.locator('#survey-moth-report')).toHaveCount(0);
  await expect(
    homePage
      .locator('#surveys-list')
      .getByRole('button', { name: 'Upload', exact: true })
  ).toBeVisible();
  await homePage.goto(surveyURL);
  await expect(
    homePage.locator('ion-modal[aria-label="Recording tips"]')
  ).toBeHidden();
  await expect(
    homePage.locator('#survey-moth-home b').filter({ hasText: /^E2E meadow$/ })
  ).toBeVisible();
  await homePage.goto(trapURL);
  await expect(
    trap.getByRole('link', { name: /First moth trap/ })
  ).toBeVisible();
});

test('keeps a moth photo offline and allows manual identification before finishing', async ({
  homePage,
}) => {
  await openSurvey(homePage, 'ecosystem', 'Moths');
  await selectSite(homePage);
  const sampleId = homePage.url().split('/').pop()!;
  const trap = await addTrap(homePage);

  await homePage.context().setOffline(true);
  await expect
    .poll(() => homePage.evaluate(() => navigator.onLine))
    .toBe(false);

  const chooser = homePage.waitForEvent('filechooser');
  await trap.getByRole('button', { name: 'Add species', exact: true }).click();
  await (
    await chooser
  ).setFiles('src/Info/OnboardingScreensRequired/Components/images/first.jpg');

  await expect(trap.getByText('Unidentified', { exact: true })).toBeVisible();
  await trap.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(
    homePage.getByRole('alertdialog', { name: 'Trap incomplete' })
  ).toContainText('Moth has not been identified');
  await homePage.getByRole('button', { name: 'Got it', exact: true }).click();
  await expect(homePage.getByRole('alertdialog')).not.toBeVisible();

  await expect(trap.locator('.list-avatar img')).toBeVisible();
  await trap.getByText('Unidentified', { exact: true }).click();
  await expect(homePage).toHaveURL(/\/trap\/[^/]+\/occurrence\/[^/]+$/);
  const occurrence = homePage.locator('#survey-moth-occurrence');
  await expect(occurrence).toBeVisible();
  await expect(
    occurrence.getByRole('button', { name: 'Re-identify', exact: true })
  ).toBeEnabled();
  await expect(
    occurrence.getByText(
      'Add 3 photos from different angles for more accurate identification.',
      {
        exact: false,
      }
    )
  ).toBeVisible();
  await expect(occurrence.locator('.list-avatar')).toHaveCount(0);
  await expect(occurrence.locator('.photo-picker .img img')).toHaveCount(1);

  const occurrenceURL = homePage.url();
  await occurrence
    .getByRole('link', { name: 'Select species', exact: true })
    .click();
  const search = homePage.locator('#moth-taxon-search');
  await expect(search).toBeVisible();
  await search.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(homePage).toHaveURL(occurrenceURL);
  await occurrence
    .getByRole('link', { name: 'Select species', exact: true })
    .click();
  await selectSpecies(homePage, 'Noctua', /Noctua pronuba/);
  await expect(homePage).toHaveURL(occurrenceURL);
  await expect(
    occurrence.getByText('Large Yellow Underwing', { exact: true })
  ).toBeVisible();
  await expect(occurrence.locator('.photo-picker .img img')).toHaveCount(1);
  await expect(
    occurrence.getByRole('img', { name: 'Selected by you' })
  ).toBeVisible();
  await expect(occurrence.locator('canvas')).toHaveCount(0);
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    samples: [
      expect.objectContaining({
        occurrences: [
          expect.objectContaining({
            data: expect.objectContaining({
              taxon: expect.objectContaining({
                warehouseId: 77493,
                machineInvolvement: 1,
              }),
              'occAttr:1218': 1,
            }),
            media: [expect.anything()],
          }),
        ],
      }),
    ],
  });

  await occurrence.locator('.photo-picker .img img').click();
  await homePage
    .getByRole('button', { name: 'Delete photo', exact: true })
    .click();
  await homePage
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete', exact: true })
    .click();
  await expect(occurrence.locator('.photo-picker .img img')).toHaveCount(0);
  await expect(
    occurrence.getByRole('button', { name: 'Re-identify', exact: true })
  ).toBeDisabled();
  await occurrence.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(
    trap.getByRole('img', { name: 'Selected by you' })
  ).toBeVisible();
  await expect(trap.locator('canvas')).toHaveCount(0);
});
