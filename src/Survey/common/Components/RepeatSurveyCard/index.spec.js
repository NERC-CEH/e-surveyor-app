import GPS from 'helpers/GPS';
import beetleSurvey from 'Survey/Ecosystem/Beetle/config';
import mothSurvey from 'Survey/Ecosystem/Moth/config';
import structuredSurvey from 'Survey/Habitat/Structured/config';
import repeatedLocationsBlock from 'Survey/common/repeatedLocations';
import { copyVisitLocations } from '.';

jest.mock('./LastVisitModal', () => () => null);
jest.mock('helpers/GPS', () => ({
  start: jest.fn().mockResolvedValue('gps-watch'),
  stop: jest.fn(),
}));

const location = { latitude: 51.5, longitude: -0.1 };

it.each([beetleSurvey, mothSurvey, structuredSurvey])(
  'copies locations into fresh sub-samples for $name',
  survey => {
    // Given
    const sample = survey.create();
    const oldVisit = {
      id: '12345',
      samples: [
        { data: { location, comment: 'Previous visit' } },
        { data: {} },
      ],
    };
    GPS.start.mockClear();

    // When
    copyVisitLocations(sample, oldVisit);

    // Then
    const [first, second] = sample.samples;
    expect(sample.samples).toHaveLength(2);
    expect(sample.toJSON().metadata[repeatedLocationsBlock.id]).toBe(
      oldVisit.id
    );
    expect(sample.toDTO().values).not.toHaveProperty('repeated_locations');
    expect(first.data.location).toEqual(location);
    expect(first.data.location).not.toBe(location);
    expect(first.data.comment).toBeUndefined();
    expect(second.data.location).toBeNull();
    expect(GPS.start).not.toHaveBeenCalled();
  }
);
