import Occurrence from 'models/occurrence';
import GPS from 'helpers/GPS';
import { MachineInvolvement } from 'Survey/common/config';
import survey from './config';

jest.mock('helpers/GPS', () => ({
  start: jest.fn().mockResolvedValue('gps-watch'),
  stop: jest.fn(),
}));

const trapLocation = { latitude: 51.5, longitude: -0.1 };

describe('moth trap catch', () => {
  it('only allows an empty trap after confirming that nothing was caught', () => {
    // Given
    const sample = survey.create();
    sample.data.locationId = 'site-id';
    const trap = survey.smp.create({ location: trapLocation });
    trap.data.date = sample.data.date;
    sample.samples.push(trap);

    // When
    const unconfirmed = sample.validateRemote();
    trap.metadata.nothingCaught = true;
    const confirmed = sample.validateRemote();
    const submission = sample.toDTO();

    // Then
    expect(unconfirmed.models[trap.cid].attributes.errors).toContain(
      'Add moth records or select “No moths caught”.'
    );
    expect(confirmed).toBeNull();
    expect(submission.samples).toHaveLength(1);
    expect(submission.samples[0].occurrences).toHaveLength(0);
  });

  it.each([{ media: [] }, { media: [{}] }, { media: [{}, {}] }])(
    'requires a photo on each identified occurrence: %p',
    ({ media }) => {
      // Given
      const sample = survey.create();
      sample.data.locationId = 'site-id';
      const trap = survey.smp.create({ location: trapLocation });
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
  it('defaults to the previous local calendar day across a month boundary', () => {
    // Given
    jest.useFakeTimers({ now: new Date(2026, 11, 1, 0, 30) });

    // When
    const trap = survey.smp.create({ location: trapLocation });
    jest.useRealTimers();

    // Then
    expect(trap.data.date).toBe('2026-11-30');
  });

  it.each([undefined, null, ''])(
    'rejects a survey with a missing trap date: %p',
    date => {
      // Given
      const sample = survey.create();
      sample.data.locationId = 'site-id';
      const datedTrap = survey.smp.create({ location: trapLocation });
      datedTrap.data.date = sample.data.date;
      datedTrap.metadata.nothingCaught = true;
      const undatedTrap = survey.smp.create({ location: trapLocation });
      undatedTrap.data.date = date;
      undatedTrap.metadata.nothingCaught = true;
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

  it.each([undefined, null, { latitude: 51.5 }])(
    'rejects a missing or incomplete trap location: %p',
    location => {
      // Given
      const trap = survey.smp.create({ location: null });
      trap.data.date = '2026-11-24';
      trap.data.location = location;
      trap.metadata.nothingCaught = true;

      // When
      const error = survey.smp.verify(trap.data, trap);

      // Then
      expect(error.issues).toEqual([
        expect.objectContaining({ message: 'Location is missing.' }),
      ]);
    }
  );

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

  it('requires a manually set location if GPS fails', async () => {
    // Given
    const sample = survey.create();
    sample.data.locationId = 'site-id';
    const trap = survey.smp.create();
    trap.data.date = sample.data.date;
    trap.metadata.nothingCaught = true;
    sample.samples.push(trap);
    await Promise.resolve();

    // When
    GPS.start.mock.calls[0][0].callback(new Error('No GPS fix'));
    const error = sample.validateRemote();
    trap.data.location = trapLocation;
    const corrected = sample.validateRemote();

    // Then
    expect(GPS.start).toHaveBeenCalledTimes(1);
    expect(error.models[trap.cid].attributes.errors).toContain(
      'Location is missing.'
    );
    expect(corrected).toBeNull();
  });
});
