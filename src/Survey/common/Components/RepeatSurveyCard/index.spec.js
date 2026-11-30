import GPS from 'helpers/GPS';
import beetleSurvey from 'Survey/Ecosystem/Beetle/config';
import structuredSurvey from 'Survey/Habitat/Structured/config';
import { copyVisitLocations } from '.';

jest.mock('./LastVisitModal', () => () => null);
jest.mock('helpers/GPS', () => ({
  start: jest.fn().mockResolvedValue('gps-watch'),
  stop: jest.fn(),
}));

const location = { latitude: 51.5, longitude: -0.1 };

it.each([beetleSurvey, structuredSurvey])(
  'copies locations into fresh sub-samples for $name',
  survey => {
    // Given
    const sample = survey.create();
    const oldVisit = {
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
    expect(first.data.location).toEqual(location);
    expect(first.data.location).not.toBe(location);
    expect(first.data.comment).toBeUndefined();
    expect(second.data.location).toBeNull();
    expect(GPS.start).not.toHaveBeenCalled();
  }
);
