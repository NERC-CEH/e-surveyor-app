import { occurrenceAbundanceAttr } from 'Survey/common/config';
import { NOT_A_BEETLE, UNKNOWN_BEETLE, beetleSizeAttr } from '../config';
import summarise from './summarise';

jest.mock('models/image', () => jest.fn());
jest.mock('models/occurrence', () => jest.fn());
jest.mock('models/sample', () => jest.fn());

it('groups species across traps while counting unknowns and excluding non-beetles', () => {
  // Given
  const species = { warehouseId: 617420, scientificName: 'Carabus violaceus' };
  const occurrence = (taxon, abundance, size, photo) => ({
    data: { taxon, [occurrenceAbundanceAttr.id]: abundance },
    metadata: { [beetleSizeAttr.id]: size },
    media: photo ? [{ getURL: () => photo }] : [],
  });
  const traps = [
    {
      metadata: { trapDisturbance: 'flooded' },
      occurrences: [
        occurrence(species, 2, 'large'),
        occurrence(NOT_A_BEETLE, 3),
        occurrence(UNKNOWN_BEETLE, 2),
      ],
    },
    {
      metadata: { trapDisturbance: 'not-recorded' },
      occurrences: [
        occurrence(species, undefined, 'medium', 'beetle.jpg'),
        occurrence(undefined, 1),
      ],
    },
    { metadata: { nothingCaught: true }, occurrences: [] },
  ];

  // When
  const summary = summarise(traps);

  // Then
  expect(summary).toEqual({
    individuals: 6,
    unidentified: 3,
    excluded: 3,
    emptyTraps: 1,
    disturbedTraps: [1],
    species: [
      {
        taxon: species,
        count: 3,
        photo: 'beetle.jpg',
        sizes: new Map([
          ['Large (>10 mm)', 2],
          ['Medium (5–10 mm)', 1],
        ]),
        traps: new Map([
          [1, 2],
          [2, 1],
        ]),
      },
    ],
  });
});
