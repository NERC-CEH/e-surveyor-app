import { makeSpeciesIndex } from './species';

describe('moth species index', () => {
  it('filters UKSI to moths and preserves IDs, common names and synonyms', () => {
    // Given
    const taxa = [
      {
        id: '1',
        taxonGroup: '114',
        taxon: 'Noctua pronuba',
        commonName: 'Large Yellow Underwing',
        synonym: 'Yellow Underwing',
      },
      { id: '2', taxonGroup: '114', taxon: 'Noctua' },
      {
        id: '3',
        taxonGroup: '96',
        taxon: 'Trifolium repens',
        commonName: 'White Clover',
      },
    ];

    // When
    const index = makeSpeciesIndex(taxa);

    // Then
    expect(index.scientificNames).toEqual([
      [2, 'Noctua', '', [[1, 'pronuba', 'NBNSYS0000006193']]],
    ]);
    expect(index.commonNames.map(taxon => taxon.commonName)).toEqual([
      'Large Yellow Underwing',
      'Yellow Underwing',
    ]);
    expect(index.commonNames.every(taxon => taxon.warehouseId === 1)).toBe(
      true
    );
  });

  it('rejects malformed UKSI data', () => {
    // Given
    const taxa = [{ id: 'invalid', taxonGroup: '114', taxon: 'Noctua' }];

    // When
    // Then
    expect(() => makeSpeciesIndex(taxa)).toThrow();
  });
});
