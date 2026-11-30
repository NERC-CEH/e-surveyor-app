import GPS from 'helpers/GPS';
import survey from './config';

jest.mock('helpers/GPS', () => ({
  start: jest.fn().mockResolvedValue('gps-watch'),
  stop: jest.fn(),
}));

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
