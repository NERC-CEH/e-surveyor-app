import { expect, test } from './fixtures';
import {
  expectPending,
  openSurvey,
  selectSite,
  waitForStoredData,
} from './utils';

test('requires at least one trap', async ({ homePage }) => {
  await openSurvey(homePage, 'ecosystem', 'Ground Beetles (Carabids)');
  await selectSite(homePage);
  await homePage
    .locator('#beetle-details')
    .getByRole('button', { name: 'Finish', exact: true })
    .click();
  await expect(homePage.getByRole('alertdialog')).toContainText(
    'Please add at least one trap'
  );
});

test('adds a trap and finishes locally', async ({ homePage }) => {
  await openSurvey(homePage, 'ecosystem', 'Ground Beetles (Carabids)');
  await selectSite(homePage);
  const survey = homePage.locator('#beetle-details');
  const surveyURL = homePage.url();
  const sampleId = surveyURL.split('/').pop()!;
  await survey.getByRole('button', { name: 'Add trap', exact: true }).click();
  const trap = homePage.locator('#transect-trap');
  await trap.getByRole('textbox', { name: 'Notes' }).fill('Edge trap');
  await expect(trap.getByRole('link', { name: /Location/ })).not.toContainText(
    'No location'
  );
  const finishTrap = trap.getByRole('button', { name: 'Finish', exact: true });
  await finishTrap.click();
  const alert = homePage.getByRole('alertdialog');
  await expect(alert).toContainText('Date put out is missing');
  await alert.getByRole('button', { name: 'Got it', exact: true }).click();
  await trap.locator('ion-datetime-button').click();
  await expect(homePage.locator('ion-datetime')).toBeVisible();
  await homePage.keyboard.press('Escape');
  const period = trap.getByRole('textbox', { name: 'Trapping period' });
  await period.fill('1');
  await period.press('Tab');
  const emptyTrap = homePage.getByRole('switch', { name: 'No beetles caught' });
  await trap.locator('label').filter({ has: emptyTrap }).click();
  await expect(emptyTrap).toBeChecked();
  await finishTrap.click();
  await expect(homePage).toHaveURL(surveyURL);
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    samples: [
      expect.objectContaining({
        metadata: { saved: true, nothingCaught: true },
      }),
    ],
  });
  await survey.getByRole('button', { name: 'Finish', exact: true }).click();
  await homePage
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Not yet' })
    .click();
  await expect(homePage).toHaveURL(/\/home\/surveys\?segment=pending$/);
  await waitForStoredData(homePage, 'samplesStore', sampleId, {
    metadata: { saved: true },
  });
  await expectPending(homePage, 'Beetle trap');
  await homePage.goto(surveyURL);
  await survey.getByRole('link', { name: 'Trap #1', exact: true }).click();
  await expect(trap.getByRole('textbox', { name: 'Notes' })).toHaveValue(
    'Edge trap'
  );
  await expect(finishTrap).toHaveCount(0);
});
