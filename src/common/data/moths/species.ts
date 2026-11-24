import { z } from 'zod';
import type { SpeciesList } from 'common/Components/TaxonSearch/utils/searchEngine';
import type { Genus } from 'common/Components/TaxonSearch/utils/searchHelpers';
import traits from './traits';

export const MOTH_GROUP_ID = 114;

const taxonSchema = z.object({
  id: z.coerce.number().int().positive(),
  taxonGroup: z.coerce.number().int(),
  taxon: z.string().min(1),
  commonName: z.string().nullish(),
  synonym: z.string().nullish(),
});

export const makeSpeciesIndex = (data: unknown): SpeciesList => {
  const moths = z
    .array(taxonSchema)
    .parse(data)
    .filter(taxon => taxon.taxonGroup === MOTH_GROUP_ID)
    .sort((a, b) => a.taxon.localeCompare(b.taxon));
  const tvks = new Map(traits.map(taxon => [taxon.scientificName, taxon.tvk]));
  const genera = new Map<string, Genus>();
  const commonNames: SpeciesList['commonNames'] = [];

  moths.forEach(taxon => {
    const [genusName, ...rest] = taxon.taxon.split(' ');
    const tvk = tvks.get(taxon.taxon) || '';
    let genus = genera.get(genusName);

    if (!genus) {
      genus = [0, genusName, '', []];
      genera.set(genusName, genus);
    }

    if (rest.length) {
      genus[3]!.push([taxon.id, rest.join(' '), tvk]);
    } else {
      genus[0] = taxon.id;
      genus[2] = tvk;
    }

    const names = new Set([taxon.commonName, taxon.synonym]);
    names.forEach(commonName => {
      if (!commonName) return;

      commonNames.push({
        warehouseId: taxon.id,
        scientificName: taxon.taxon,
        commonName,
        tvk,
      });
    });
  });

  return { scientificNames: [...genera.values()], commonNames };
};
