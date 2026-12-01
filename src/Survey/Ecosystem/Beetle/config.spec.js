import GPS from 'helpers/GPS';
import survey, {
  beetleMeasuredLengthAttr,
  beetleSizeAttr,
  trapDaysAttr,
} from './config';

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

it('stores disturbance and weather locally without adding warehouse fields', () => {
  // Given
  const trap = survey.smp.create({ location });
  trap.metadata.trapDisturbance = 'flooded';
  trap.metadata.trapWeather = 'heavy-rain';

  // When
  const saved = trap.toJSON();
  const submitted = trap.toDTO();

  // Then
  expect(saved.metadata).toMatchObject({
    trapDisturbance: 'flooded',
    trapWeather: 'heavy-rain',
  });
  expect(submitted.values).not.toHaveProperty('trap_disturbance');
  expect(submitted.values).not.toHaveProperty('trap_weather');
});

it('stores beetle measurements locally without submitting unconfigured attributes', () => {
  // Given
  const beetle = survey.smp.occ.create({});
  beetle.metadata[beetleSizeAttr.id] = 'medium';
  beetle.metadata[beetleMeasuredLengthAttr.id] = 7.5;

  // When
  const saved = beetle.toJSON();
  const submitted = beetle.toDTO();

  // Then
  expect(saved.metadata).toMatchObject({
    [beetleSizeAttr.id]: 'medium',
    [beetleMeasuredLengthAttr.id]: 7.5,
  });
  expect(submitted.values).not.toHaveProperty('beetle_size');
  expect(submitted.values).not.toHaveProperty('beetle_measured_length');
});

it('asks for a species when a beetle has not been identified', () => {
  // Given
  const visit = survey.create();
  const trap = survey.smp.create({ location });
  const beetle = survey.smp.occ.create({});
  visit.samples.push(trap);
  trap.occurrences.push(beetle);

  // When
  const error = visit.validateRemote();

  // Then
  expect(error.models[trap.cid].models[beetle.cid].attributes.errors).toEqual([
    'Select a species for this beetle.',
  ]);
});

it('submits the warehouse ID rather than the beetle identification object', () => {
  // Given
  const visit = survey.create();
  const trap = survey.smp.create({ location });
  const beetle = survey.smp.occ.create({});
  beetle.data.taxon = {
    warehouseId: 617420,
    scientificName: 'Carabus violaceus',
  };
  visit.samples.push(trap);
  trap.occurrences.push(beetle);

  // When
  const submitted = beetle.toDTO();

  // Then
  expect(submitted.values.taxa_taxon_list_id).toBe(617420);
});

it('blocks finishing while a later beetle photo is still being identified', () => {
  // Given
  const visit = survey.create();
  visit.data.locationId = 'site-id';
  const trap = survey.smp.create({ location });
  const firstBeetle = survey.smp.occ.create({});
  const secondBeetle = survey.smp.occ.create({});
  visit.samples.push(trap);
  trap.occurrences.push(firstBeetle, secondBeetle);
  secondBeetle.identification.identifying = true;

  // When
  const error = visit.validateRemote();

  // Then
  expect(error.attributes.errors).toContain(
    'Some photos are still being identified.'
  );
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
