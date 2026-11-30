import type { SearchResult } from '@flumens/models/dist/Stores/Indicia/Taxa';
import { taxaStore } from 'models/store';
import { ensureChecklistReady } from 'helpers/preloadTaxa';
import searchTaxa from './searchEngine';

jest.mock('helpers/preloadTaxa', () => ({ ensureChecklistReady: jest.fn() }));
jest.mock('models/store', () => ({ taxaStore: { search: jest.fn() } }));

const moth: SearchResult = {
  warehouseId: -1,
  preferredId: 77493,
  taxonGroupId: 114,
  foundInName: 'commonName',
  commonName: 'Large Yellow Underwing',
  scientificName: 'Noctua pronuba',
  externalKey: 'NBNSYS0000006193',
  data: { frequency: 0, difficulty: 2 },
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(taxaStore.search).mockResolvedValue([moth]);
});

it('waits for the requested checklist before searching it', async () => {
  // Given
  let release!: () => void;
  jest.mocked(ensureChecklistReady).mockReturnValueOnce(
    new Promise<void>(resolve => {
      release = resolve;
    })
  );

  // When
  const search = searchTaxa('underwing', 'moths');

  // Then
  expect(ensureChecklistReady).toHaveBeenCalledWith('moths');
  expect(taxaStore.search).not.toHaveBeenCalled();

  // When
  release();
  await search;

  // Then
  expect(taxaStore.search).toHaveBeenCalledWith({
    searchPhrase: 'underwing',
    language: 'eng',
    maxResults: 300,
    where: expect.any(Function),
  });
});

it('maps local aliases to warehouse IDs and preserves metadata', async () => {
  // Given
  // When
  const results = await searchTaxa('underwing', 'moths');

  // Then
  expect(results[0]).toEqual({
    warehouseId: 77493,
    preferredId: 77493,
    taxonGroupId: 114,
    foundInName: 'commonName',
    commonName: 'Large Yellow Underwing',
    scientificName: 'Noctua pronuba',
    tvk: 'NBNSYS0000006193',
    frequency: 0,
    difficulty: 2,
  });
});

it('keeps warehouse IDs and sorts missing frequencies after zero', async () => {
  // Given
  jest.mocked(taxaStore.search).mockResolvedValue([
    { ...moth, warehouseId: 1, data: { frequency: '10', difficulty: null } },
    { ...moth, warehouseId: 2, data: { frequency: 0 } },
    { ...moth, warehouseId: 3, data: { frequency: 10 } },
  ]);

  // When
  const results = await searchTaxa('plant', 'plants');

  // Then
  expect(results.map(({ warehouseId }) => warehouseId)).toEqual([3, 2, 1]);
  expect(results[2].frequency).toBeUndefined();
  expect(results[2].difficulty).toBeUndefined();
});
