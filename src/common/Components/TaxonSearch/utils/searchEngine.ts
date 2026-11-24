/** ****************************************************************************
 * Generates species list suggestions.
 **************************************************************************** */
import commonNames from 'common/data/commonNames/index.json';
import species from 'common/data/species/index.json';
import searchCommonNames from './commonNamesSearch';
import searchSciNames from './scientificNamesSearch';
import type { Genera, Species } from './searchHelpers';

const MAX = 300;

export type SpeciesList = {
  scientificNames: Genera;
  commonNames: Omit<Species, 'foundInName'>[];
};

const plantSpecies: SpeciesList = {
  scientificNames: species as Genera,
  commonNames,
};

type Options = {
  maxResults?: number;
  species?: SpeciesList;
};

const API = {
  /**
   * Returns an array of species in format
   {
     arrayId: "Genus array index"
     speciesId: "Species array index"
     speciesNameId: "Species name index" //to know where found
     warehouseId: "Warehouse id"
     group: "Species group"
     scientificName: "Scientific name"
     commonName: "Common name"
     synonym: "Common name synonym"
     tvk: "TVK"
   }
   */
  async search(
    searchPhrase: string,
    options: Options = {}
  ): Promise<Species[]> {
    // todo Accent Folding: https://alistapart.com/article/accent-folding-for-auto-complete

    const results: Species[] = [];

    if (!searchPhrase) {
      return results;
    }

    const maxResults = options.maxResults || MAX;

    // normalize the search phrase
    const normSearchPhrase = searchPhrase.toLowerCase();

    const speciesList = options.species || plantSpecies;
    searchCommonNames(normSearchPhrase, results, speciesList.commonNames);
    const names = Object.fromEntries(
      speciesList.commonNames.map(taxon => [
        taxon.scientificName,
        taxon.commonName || '',
      ])
    );

    // search sci names
    searchSciNames(
      speciesList.scientificNames,
      normSearchPhrase,
      results,
      maxResults,
      false,
      names
    );

    const byFrequency = (t1: Species, t2: Species) =>
      (Number.isFinite(t2.frequency) ? t2.frequency! : -1) -
      (Number.isFinite(t1.frequency) ? t1.frequency! : -1); // defaulting to -1 so that genera/species with no frequency value are pushed to the bottom
    results.sort(byFrequency);

    return results;
  },
};

export default API;
