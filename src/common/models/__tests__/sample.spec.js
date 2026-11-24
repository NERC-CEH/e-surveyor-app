import { reaction } from 'mobx';
import { device } from '@flumens';
import appModel from 'models/app';
import mothSurveyConfig from 'Survey/Ecosystem/Moth/config';
import { MachineInvolvement } from 'Survey/common/config';
import Occurrence from '../occurrence';
import Sample from '../sample';

jest.mock('mobx', () => ({
  ...jest.requireActual('mobx'),
  reaction: jest.fn(),
}));

jest.mock('@flumens', () => {
  const actual = jest.requireActual('@flumens');

  return {
    ...actual,
    device: {
      ...actual.device,
      isOnline: true,
    },
  };
});

jest.mock('models/user', () => ({
  checkActivation: jest.fn(),
}));

const getDeferred = () => {
  let resolve;
  let reject;

  const promise = new Promise((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });

  return { promise, resolve, reject };
};

const getFakeSample = (overrides = {}) => ({
  isSynchronising: false,
  requiresRemoteSync: jest.fn(() => true),
  validateRemote: jest.fn(() => null),
  cleanUp: jest.fn(),
  data: { surveyId: 'survey-id' },
  syncedAt: undefined,
  saveRemote: jest.fn(),
  updateRemote: jest.fn(),
  ...overrides,
});

describe('Sample', () => {
  beforeEach(() => {
    const userModel = jest.requireMock('models/user');

    userModel.checkActivation.mockResolvedValue(true);
  });

  describe('getSupportedSpeciesList', () => {
    it('should return pollinators list', () => {
      // Given
      const plants = [['Poterium sanguisorba']];

      // When
      const pollinators = Sample.getSupportedSpeciesList(plants);

      // Then
      expect(pollinators).toEqual([
        {
          group: 'Butterfly',
          plant: 'Poterium sanguisorba',
          pollinator: 'Polyommatus icarus',
          pollinatorCommonName: 'Common Blue',
        },
      ]);
    });
  });

  describe('reconnect identification', () => {
    let settings;
    let connectionType;

    beforeEach(() => {
      settings = { ...appModel.data };
      connectionType = device.connectionType;
      appModel.data.useAutoIDWhenBackOnline = true;
      appModel.data.useWiFiDataConnection = false;
      jest.spyOn(Occurrence.prototype, 'identify').mockResolvedValue();
    });

    afterEach(() => {
      Object.assign(appModel.data, settings);
      device.connectionType = connectionType;
      jest.restoreAllMocks();
      reaction.mockClear();
    });

    const createSample = (occurrences, options = {}) => {
      const sample = new Sample({
        data: { surveyId: mothSurveyConfig.id },
        occurrences,
        ...options,
      });
      const [, reconnect] = reaction.mock.calls[reaction.mock.calls.length - 1];

      return { sample, reconnect };
    };

    it('identifies every pending moth without replacing human selections or duplicating work', () => {
      // Given
      const humanSelections = [
        MachineInvolvement.HUMAN,
        MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED_LOW,
        MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED,
        MachineInvolvement.HUMAN_ACCEPTED_PREFERRED,
      ].map(machineInvolvement => ({
        data: { taxon: { warehouseId: 123, machineInvolvement } },
        media: [{}],
      }));
      const { sample, reconnect } = createSample([
        humanSelections[0],
        { media: [{}] },
        ...humanSelections.slice(1),
        { media: [{}] },
        { media: [{ data: { identified: true } }] },
        {},
        { media: [{ data: { identified: true } }, {}] },
        { media: [{}] },
      ]);
      const occurrences = [...sample.occurrences];
      occurrences.forEach(occurrence => {
        occurrence.identify = jest.fn().mockResolvedValue();
      });
      occurrences[5].identification.identifying = true;

      // When
      reconnect(true);

      // Then
      occurrences.forEach((occurrence, index) => {
        expect(occurrence.identify).toHaveBeenCalledTimes(
          [1, 8, 9].includes(index) ? 1 : 0
        );
      });
      expect(occurrences[0].data.taxon).toEqual({
        warehouseId: 123,
        machineInvolvement: MachineInvolvement.HUMAN,
      });
    });

    it.each([
      ['offline', false, {}, {}, 'wifi'],
      [
        'auto ID disabled',
        true,
        { useAutoIDWhenBackOnline: false },
        {},
        'wifi',
      ],
      [
        'Wi-Fi only on cellular',
        true,
        { useWiFiDataConnection: true },
        {},
        'cellular',
      ],
      ['uploaded', true, {}, { id: 123 }, 'wifi'],
    ])(
      'skips identification when %s',
      (_, online, preferences, options, connection) => {
        // Given
        Object.assign(appModel.data, preferences);
        device.connectionType = connection;
        const { sample, reconnect } = createSample([{ media: [{}] }], options);

        // When
        reconnect(online);

        // Then
        expect(sample.occurrences[0].identify).not.toHaveBeenCalled();
      }
    );

    it('handles a failed identification without preventing the next pending moth', async () => {
      // Given
      const error = new Error('Identification failed');
      const log = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { sample, reconnect } = createSample([
        { media: [{}] },
        { media: [{}] },
      ]);
      sample.occurrences[0].identify.mockRejectedValueOnce(error);

      // When
      reconnect(true);
      await Promise.resolve();

      // Then
      expect(Occurrence.prototype.identify).toHaveBeenCalledTimes(2);
      expect(log).toHaveBeenCalledWith(error);
    });
  });

  describe('syncRemote', () => {
    it('awaits saveRemote before resolving for unsynced samples', async () => {
      // Given
      const deferred = getDeferred();
      const pending = Symbol('pending');
      const sample = getFakeSample({
        saveRemote: jest.fn(() => deferred.promise),
      });

      // When
      const syncPromise = Sample.prototype.syncRemote.call(sample);

      // Then
      await Promise.resolve();
      expect(sample.saveRemote).toHaveBeenCalledTimes(1);
      await expect(
        Promise.race([syncPromise, Promise.resolve(pending)])
      ).resolves.toBe(pending);

      deferred.resolve();
      await expect(syncPromise).resolves.toBe(true);
    });

    it('awaits updateRemote before resolving for synced samples', async () => {
      // Given
      const deferred = getDeferred();
      const pending = Symbol('pending');
      const sample = getFakeSample({
        syncedAt: '2026-08-03T00:00:00.000Z',
        updateRemote: jest.fn(() => deferred.promise),
      });

      // When
      const syncPromise = Sample.prototype.syncRemote.call(sample);

      // Then
      await Promise.resolve();
      expect(sample.updateRemote).toHaveBeenCalledTimes(1);
      await expect(
        Promise.race([syncPromise, Promise.resolve(pending)])
      ).resolves.toBe(pending);

      deferred.resolve();
      await expect(syncPromise).resolves.toBe(true);
    });

    it('returns false and calls onError when saveRemote rejects', async () => {
      // Given
      const error = new Error('Upload failed');
      const onError = jest.fn();
      const sample = getFakeSample({
        saveRemote: jest.fn(() => Promise.reject(error)),
      });

      // When
      const result = await Sample.prototype.syncRemote.call(sample, onError);

      // Then
      expect(result).toBe(false);
      expect(onError).toHaveBeenCalledWith(error);
    });
  });
});
