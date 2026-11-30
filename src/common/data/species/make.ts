import fs from 'fs';
import type { TaxonRow } from '@flumens/models/dist/Stores/Indicia/Taxa';
import plants from '../cacheRemote/uksi_plants.json';

const groupIds: Record<string, number> = {
  'flowering plant': 89,
  alga: 67,
  moss: 133,
  liverwort: 129,
  conifer: 81,
  fern: 87,
  horsetail: 99,
  quillwort: 137,
  clubmoss: 78,
  stonewort: 148,
  hornwort: 97,
  undetermined: 218,
  ginkgo: 94,
  chromist: 168,
  bacterium: 71,
  unassigned: 153,
  lichen: 128,
};

const taxa = plants.filter(row => ['Latin', 'English'].includes(row.language));
const ids = new Set(taxa.map(row => row.id));

// Some English names reference a preferred row absent from the worksheet.
taxa.forEach(row => {
  if (row.language !== 'English' || ids.has(row.preferredTaxaTaxonListId))
    return;

  taxa.push({
    ...row,
    id: row.preferredTaxaTaxonListId,
    taxon: row.preferredTaxon,
    language: row.preferredLanguage,
  });
  ids.add(row.preferredTaxaTaxonListId);
});

const species: TaxonRow[] = taxa.map(row => ({
  id: row.id,
  preferredTaxaTaxonListId: row.preferredTaxaTaxonListId,
  parentId: row.parentId,
  taxonGroupId: groupIds[row.taxonGroup] ?? groupIds.undetermined,
  languageIso: row.language === 'Latin' ? 'lat' : 'eng',
  taxon: row.taxon,
  externalKey: row.externalKey,
  data: { frequency: row.frequency, difficulty: row.difficulty },
}));

if (!species.length) throw new Error('Refusing to generate an empty checklist');

fs.writeFileSync('./data.json', JSON.stringify(species));

const manifestPath = '../species.json';
const versions = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
versions.plants = Date.now();
fs.writeFileSync(manifestPath, `${JSON.stringify(versions, null, 2)}\n`);
