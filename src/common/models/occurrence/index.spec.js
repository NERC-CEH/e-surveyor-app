import beetleSurveyConfig from 'Survey/Ecosystem/Beetle/config';
import mothSurveyConfig from 'Survey/Ecosystem/Moth/config';
import { occurrenceAbundanceAttr } from 'Survey/common/config';
import Occurrence from '.';
import Media from '../image';
import identifyImage from './services/indiciaAI';

jest.mock('./services/indiciaAI', () => jest.fn());

const mothSuggestion = {
  warehouseId: 123,
  probability: 0.95,
  commonNames: ['Garden Tiger'],
  scientificName: 'Arctia caja',
  tvk: 'moth-tvk',
};

describe('Occurrence identification', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Media.prototype, 'uploadFile').mockResolvedValue(true);
    jest
      .spyOn(Media.prototype, 'getRemoteURL')
      .mockReturnValue('https://example.com/moth.jpg');
    identifyImage.mockResolvedValue({
      classifierVersion: '1',
      suggestions: [mothSuggestion],
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('identifies and reidentifies a standalone moth', async () => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });

    // When
    await occurrence.identify('moth');
    await occurrence.identify('moth');

    // Then
    expect(identifyImage).toHaveBeenCalledTimes(2);
    expect(identifyImage).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'waarneming', taxonGroupId: 114 })
    );
    expect(occurrence.data.taxon).toEqual(
      expect.objectContaining({ scientificName: mothSuggestion.scientificName })
    );
    expect(occurrence.media[0].data.identified).toBe(true);
    expect(occurrence.isIdentifying).toBe(false);
  });

  it('sends all moth photos in one request and selects the highest score', async () => {
    // Given
    const occurrence = new Occurrence({
      media: [{ data: { identified: true } }, {}],
    });
    const originalPhoto = occurrence.media[0];
    const newPhoto = occurrence.media[1];
    Media.prototype.getRemoteURL
      .mockReturnValueOnce('old-photo')
      .mockReturnValueOnce('new-photo');
    const lowerSuggestion = { ...mothSuggestion, probability: 0.1 };
    identifyImage.mockResolvedValue({
      classifierVersion: '1',
      suggestions: [lowerSuggestion, mothSuggestion],
    });

    // When
    await occurrence.identify('moth');

    // Then
    expect(Media.prototype.uploadFile).toHaveBeenCalledTimes(2);
    expect(identifyImage).toHaveBeenCalledTimes(1);
    expect(identifyImage).toHaveBeenCalledWith(
      expect.objectContaining({
        images: ['old-photo', 'new-photo'],
        listId: 15,
        taxonGroupId: 114,
      })
    );
    expect(originalPhoto.data.identified).toBe(true);
    expect(newPhoto.data.identified).toBe(true);
    expect(occurrence.canReIdentify()).toBe(false);
    expect(occurrence.data.taxon).toEqual(
      expect.objectContaining({
        probability: mothSuggestion.probability,
        warehouseId: mothSuggestion.warehouseId,
        suggestions: [mothSuggestion, lowerSuggestion],
      })
    );
  });

  it.each([
    { suggestions: [] },
    { suggestions: [{ ...mothSuggestion, warehouseId: NaN }] },
  ])(
    'leaves a moth unidentified without a usable match: $suggestions',
    async ({ suggestions }) => {
      // Given
      const occurrence = new Occurrence({ media: [{}, {}] });
      identifyImage.mockResolvedValue({ classifierVersion: '1', suggestions });

      // When
      await occurrence.identify('moth');

      // Then
      expect(occurrence.data.taxon).toBeUndefined();
      expect(occurrence.media.every(photo => photo.data.identified)).toBe(true);
    }
  );

  it.each(['beetle', 'moth', 'plant'])(
    'clears the old taxon and suggestions when a new %s match scores below 50%%',
    async group => {
      // Given
      const occurrence = new Occurrence({
        data: { taxon: { ...mothSuggestion, suggestions: [mothSuggestion] } },
        media: [{}],
      });
      identifyImage.mockResolvedValue({
        classifierVersion: '1',
        suggestions: [{ ...mothSuggestion, probability: 0.4999 }],
      });

      // When
      await occurrence.identify(group);

      // Then
      expect(occurrence.data.taxon).toBeUndefined();
      expect(occurrence.toJSON().data.taxon).toBeUndefined();
      expect(occurrence.media[0].data.identified).toBe(true);
    }
  );

  it.each(['beetle', 'moth', 'plant'])(
    'accepts a %s suggestion at 50%%',
    async group => {
      // Given
      const probability = 0.5;
      const occurrence = new Occurrence({ media: [{}] });
      const suggestion = { ...mothSuggestion, probability };
      identifyImage.mockResolvedValue({
        classifierVersion: '1',
        suggestions: [suggestion],
      });

      // When
      await occurrence.identify(group);

      // Then
      expect(occurrence.data.taxon).toEqual(
        expect.objectContaining({
          warehouseId: suggestion.warehouseId,
          probability,
        })
      );
      expect(occurrence.media).toHaveLength(1);
      expect(occurrence.media[0].data.identified).toBe(true);
    }
  );

  it('does not identify or change the taxon when a moth photo upload fails', async () => {
    // Given
    const occurrence = new Occurrence({
      data: { taxon: mothSuggestion },
      media: [{}, {}],
    });
    Media.prototype.uploadFile
      .mockResolvedValueOnce(true)
      .mockRejectedValueOnce(new Error('Upload failed'));

    // When
    const identification = occurrence.identify('moth');

    // Then
    await expect(identification).rejects.toThrow('Upload failed');
    expect(identifyImage).not.toHaveBeenCalled();
    expect(occurrence.data.taxon).toEqual(mothSuggestion);
    expect(occurrence.media.every(photo => !photo.data.identified)).toBe(true);
    expect(occurrence.isIdentifying).toBe(false);
  });

  it('identifies and reidentifies a standalone beetle', async () => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });
    const beetleSuggestion = {
      ...mothSuggestion,
      commonNames: ['Common Shoulderblade'],
      scientificName: 'Abax parallelepipedus',
    };
    identifyImage.mockResolvedValue({
      classifierVersion: '1',
      suggestions: [beetleSuggestion],
    });

    // When
    await occurrence.identify('beetle');
    await occurrence.identify('beetle');

    // Then
    expect(identifyImage).toHaveBeenCalledTimes(2);
    expect(identifyImage).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'waarneming', listId: 280 })
    );
    expect(occurrence.data.taxon).toEqual(
      expect.objectContaining({
        scientificName: beetleSuggestion.scientificName,
      })
    );
    expect(occurrence.media[0].data.identified).toBe(true);
    expect(occurrence.isIdentifying).toBe(false);
  });

  it('keeps an existing beetle separate when re-identification finds the same species as another record', async () => {
    // Given
    const abundance = occurrenceAbundanceAttr.id;
    const occurrence = new Occurrence({
      data: { [abundance]: 2 },
      media: [{}, {}],
    });
    const match = new Occurrence({
      data: { ...occurrence.data, taxon: mothSuggestion },
    });
    const trap = { occurrences: [occurrence, match], save: jest.fn() };
    occurrence.parent = trap;

    // When
    await occurrence.identify('beetle');

    // Then
    expect(trap.occurrences).toEqual([occurrence, match]);
    expect(occurrence.data.taxon.warehouseId).toBe(mothSuggestion.warehouseId);
    expect(occurrence.data[abundance]).toBe(2);
    expect(occurrence.media).toHaveLength(2);
  });

  it('sends every beetle photo in one Waarneming request', async () => {
    // Given
    const occurrence = new Occurrence({
      media: [{ data: { identified: true } }, {}],
    });
    Media.prototype.getRemoteURL
      .mockReturnValueOnce('first-photo')
      .mockReturnValueOnce('second-photo');

    // When
    await occurrence.identify('beetle');

    // Then
    expect(Media.prototype.uploadFile).toHaveBeenCalledTimes(2);
    expect(identifyImage).toHaveBeenCalledTimes(1);
    expect(identifyImage).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'waarneming',
        listId: 280,
        images: ['first-photo', 'second-photo'],
      })
    );
    expect(occurrence.media.map(photo => photo.data.identified)).toEqual([
      true,
      true,
    ]);
  });

  it('still defaults standalone identification to plants', async () => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });
    const identifyPlant = jest
      .spyOn(occurrence, 'identifyPlant')
      .mockResolvedValue();

    // When
    await occurrence.identify();

    // Then
    expect(identifyPlant).toHaveBeenCalledTimes(1);
    expect(identifyImage).not.toHaveBeenCalled();
  });

  it.each([
    ['moth', 'identifyMoth'],
    ['beetle', 'identifyBeetle'],
    ['plant', 'identifyPlant'],
  ])('uses the explicit %s group', async (group, method) => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });
    occurrence.parent = { data: { surveyId: mothSurveyConfig.id } };
    const identify = jest.spyOn(occurrence, method).mockResolvedValue();

    // When
    await occurrence.identify(group);

    // Then
    expect(identify).toHaveBeenCalledTimes(1);
    expect(occurrence.isIdentifying).toBe(false);
  });

  it.each([
    [beetleSurveyConfig.id, 'identifyBeetle'],
    [mothSurveyConfig.id, 'identifyMoth'],
    [undefined, 'identifyPlant'],
  ])('infers the group from parent survey %s', async (surveyId, method) => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });
    occurrence.parent = { data: { surveyId } };
    const identify = jest.spyOn(occurrence, method).mockResolvedValue();

    // When
    await occurrence.identify();

    // Then
    expect(identify).toHaveBeenCalledTimes(1);
  });

  it('identifies a moth survey record', async () => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });
    const parent = {
      data: { surveyId: mothSurveyConfig.id },
      save: jest.fn(),
    };
    occurrence.parent = parent;

    // When
    await occurrence.identify();

    // Then
    expect(identifyImage).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'waarneming', taxonGroupId: 114 })
    );
    expect(occurrence.data.taxon.warehouseId).toBe(mothSuggestion.warehouseId);
  });

  it('clears the loading state when moth identification fails', async () => {
    // Given
    const occurrence = new Occurrence({ media: [{}] });
    const error = new Error('Identification failed');
    identifyImage.mockRejectedValueOnce(error);

    // When
    const identification = occurrence.identify('moth');

    // Then
    await expect(identification).rejects.toThrow(error);
    expect(occurrence.isIdentifying).toBe(false);
  });
});
