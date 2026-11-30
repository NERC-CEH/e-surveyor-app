import makeMothRows from './make';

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
    const rows = makeMothRows(taxa);

    // Then
    expect(rows.map(row => row.taxon)).toEqual([
      'Noctua pronuba',
      'Large Yellow Underwing',
      'Yellow Underwing',
      'Noctua',
    ]);
    expect(new Set(rows.map(row => row.id)).size).toBe(rows.length);
    expect(rows[1]).toMatchObject({
      languageIso: 'eng',
      preferredTaxaTaxonListId: 1,
      externalKey: 'NBNSYS0000006193',
    });
  });

  it.each([undefined, '', 'Large Yellow Underwing'])(
    'does not add empty or duplicate aliases for %s',
    synonym => {
      // Given
      const taxa = [
        {
          id: '1',
          taxonGroup: '114',
          taxon: 'Noctua pronuba',
          commonName: 'Large Yellow Underwing',
          synonym,
        },
      ];

      // When
      const rows = makeMothRows(taxa);

      // Then
      expect(rows.map(row => row.taxon)).toEqual([
        'Noctua pronuba',
        'Large Yellow Underwing',
      ]);
    }
  );

  it('rejects malformed UKSI data', () => {
    // Given
    const taxa = [{ id: 'invalid', taxonGroup: '114', taxon: 'Noctua' }];

    // When
    // Then
    expect(() => makeMothRows(taxa)).toThrow();
  });
});
