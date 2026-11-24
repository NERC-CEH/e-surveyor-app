import mothSpecies from 'common/data/moths/index.json';
import engine, { type SpeciesList } from './searchEngine';

describe('species-list search', () => {
  it.each(['Large Yellow Underwing', 'Noctua pronuba', 'nocpr'])(
    'searches the moth list for %s without using plant names',
    async phrase => {
      // Given
      const species = mothSpecies as SpeciesList;

      // When
      const results = await engine.search(phrase, { species });

      // Then
      expect(results).toContainEqual(
        expect.objectContaining({
          warehouseId: 77493,
          scientificName: 'Noctua pronuba',
          commonName: 'Large Yellow Underwing',
        })
      );
      expect(await engine.search('White Clover', { species })).toEqual([]);
    }
  );

  it('still searches the default plant list', async () => {
    // Given
    const phrase = 'Trifolium repens';

    // When
    const results = await engine.search(phrase);

    // Then
    expect(results).toContainEqual(
      expect.objectContaining({ scientificName: 'Trifolium repens' })
    );
  });
});
