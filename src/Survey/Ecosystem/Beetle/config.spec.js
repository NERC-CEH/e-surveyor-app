import GPS from 'helpers/GPS';
import survey, { trapDaysAttr } from './config';

jest.mock('helpers/GPS', () => ({
  start: jest.fn().mockResolvedValue('gps-watch'),
  stop: jest.fn(),
}));

const location = { latitude: 51.5, longitude: -0.1 };

it('requires a site on the survey and keeps coordinates on individual traps', () => {
  // Given
  const surveySample = survey.create();
  expect(GPS.start).not.toHaveBeenCalled();
  const trap = survey.smp.create({ surveySample });
  surveySample.samples.push(trap);

  // When
  const missingSite = survey.verify(surveySample.data, surveySample);
  surveySample.data.locationId = '42';
  const validSurvey = survey.verify(surveySample.data, surveySample);

  // Then
  expect(missingSite.issues[0].message).toBe('Site is missing.');
  expect(validSurvey).toBeNull();
  expect(surveySample.toDTO().values.location_id).toBe('42');
  expect(trap.validateRemote()).not.toBeNull();
  expect(GPS.start).toHaveBeenCalledTimes(1);
});

it('reports missing details on the individual beetle trap', () => {
  // Given
  const visit = survey.create();
  visit.data.locationId = 'site-id';
  const completeTrap = survey.smp.create({ location });
  completeTrap.data.date = '2026-11-24';
  completeTrap.data[trapDaysAttr.id] = 3;
  completeTrap.metadata.nothingCaught = true;
  const incompleteTrap = survey.smp.create({ location: null });
  visit.samples.push(completeTrap, incompleteTrap);

  // When
  const error = visit.validateRemote();
  const submittedTrap = visit.toDTO().samples[0];

  // Then
  expect(Object.keys(error.models)).toEqual([incompleteTrap.cid]);
  expect(error.models[incompleteTrap.cid].attributes.errors).toEqual([
    'Location is missing.',
    'Date put out is missing.',
    'Enter the trapping period in whole days.',
    'Add beetle records or select “No beetles caught”.',
  ]);
  expect(submittedTrap.values[trapDaysAttr.id]).toBe(3);
  expect(submittedTrap.values.entered_sref).toBe('51.5000000, -0.1000000');
  expect(submittedTrap.occurrences).toHaveLength(0);
});

it.each([0, 1.5])('rejects an invalid trapping period of %p days', days => {
  // Given
  const trap = survey.smp.create({ location });
  trap.data.date = '2026-11-24';
  trap.data[trapDaysAttr.id] = days;
  trap.metadata.nothingCaught = true;

  // When
  const error = survey.smp.verify(trap.data, trap);

  // Then
  expect(error.issues).toEqual([
    expect.objectContaining({ path: [trapDaysAttr.id] }),
  ]);
});
