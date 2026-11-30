import Occurrence from 'models/occurrence';
import GPS from 'helpers/GPS';
import { MachineInvolvement } from 'Survey/common/config';
import survey from './config';

jest.mock('helpers/GPS', () => ({
  start: jest.fn().mockResolvedValue('gps-watch'),
  stop: jest.fn(),
}));

describe('moth occurrence photos', () => {
  it('allows a trap with no occurrences and no photos', () => {
    // Given
    const sample = survey.create();
    sample.data.locationId = 'site-id';
    const trap = survey.smp.create();
    trap.data.date = sample.data.date;
    sample.samples.push(trap);

    // When
    const error = sample.validateRemote();

    // Then
    expect(trap.occurrences).toHaveLength(0);
    expect(trap.media).toHaveLength(0);
    expect(error).toBeNull();
  });

  it.each([{ media: [] }, { media: [{}] }, { media: [{}, {}] }])(
    'requires a photo on each identified occurrence: %p',
    ({ media }) => {
      // Given
      const sample = survey.create();
      sample.data.locationId = 'site-id';
      const trap = survey.smp.create();
      trap.data.date = sample.data.date;
      sample.samples.push(trap);
      const occurrence = new Occurrence({
        data: {
          taxon: {
            warehouseId: 77493,
            scientificName: 'Noctua pronuba',
            machineInvolvement: MachineInvolvement.HUMAN,
          },
        },
        media,
      });
      trap.occurrences.push(occurrence);

      // When
      const error = sample.validateRemote();

      // Then
      if (!media.length) {
        expect(
          error.models[trap.cid].models[occurrence.cid].attributes.errors
        ).toContain('Please add at least one photo of the moth.');
      } else {
        expect(error).toBeNull();
      }
    }
  );
});

describe('moth trap date', () => {
  it.each([undefined, null, ''])(
    'rejects a survey with a missing trap date: %p',
    date => {
      // Given
      const sample = survey.create();
      sample.data.locationId = 'site-id';
      const datedTrap = survey.smp.create();
      datedTrap.data.date = sample.data.date;
      const undatedTrap = survey.smp.create();
      undatedTrap.data.date = date;
      sample.samples.push(datedTrap, undatedTrap);

      // When
      const error = sample.validateRemote();

      // Then
      expect(error.models[undatedTrap.cid].attributes.errors).toContain(
        'Date is missing.'
      );
      expect(error.models).not.toHaveProperty(datedTrap.cid);
    }
  );
});

describe('moth trap location', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it.each([undefined, null, { latitude: 51.5, longitude: -0.1 }])(
    'accepts an absent or valid location: %p',
    location => {
      // Given
      const data = { date: '2026-11-24', location };

      // When
      const error = survey.smp.verify(data);

      // Then
      expect(error).toBeUndefined();
    }
  );

  it('still rejects incomplete coordinates', () => {
    // Given
    const data = {
      date: '2026-11-24',
      location: { latitude: 51.5 },
    };

    // When
    const error = survey.smp.verify(data);

    // Then
    expect(error).toBeDefined();
  });

  it('copies a repeated location without starting GPS', () => {
    // Given
    const location = { latitude: 51.5, longitude: -0.1 };

    // When
    const trap = survey.smp.create({ location });
    const unlocatedTrap = survey.smp.create({ location: null });

    // Then
    expect(trap.data.location).toEqual(location);
    expect(trap.data.location).not.toBe(location);
    expect(unlocatedTrap.data.location).toBeNull();
    expect(GPS.start).not.toHaveBeenCalled();
  });

  it('attempts GPS but permits submission when it fails', async () => {
    // Given
    const sample = survey.create();
    sample.data.locationId = 'site-id';
    const trap = survey.smp.create();
    trap.data.date = sample.data.date;
    sample.samples.push(trap);
    await Promise.resolve();

    // When
    GPS.start.mock.calls[0][0].callback(new Error('No GPS fix'));
    const error = sample.validateRemote();
    const submission = sample.toDTO();

    // Then
    expect(GPS.start).toHaveBeenCalledTimes(1);
    expect(trap.data.location).toBeUndefined();
    expect(error).toBeNull();
    expect(submission.samples).toHaveLength(1);
    expect(submission.samples[0].values).not.toHaveProperty('entered_sref');
  });
});
