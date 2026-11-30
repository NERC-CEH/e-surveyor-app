/* eslint-disable import-x/no-extraneous-dependencies */
import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs';
import { camelCase } from 'lodash';
import { z } from 'zod';
import type { TaxonRow } from '@flumens/models/dist/Stores/Indicia/Taxa';
import mothRarity from '../cacheRemote/moth_local_rarity.json';
import traits from './traits';

const UKSI_LIST_ID = 15;
const FETCH_LIMIT = 50000;
const WAREHOUSE_URL = 'https://warehouse1.indicia.org.uk';
const pageSchema = z.object({
  data: z.array(z.record(z.string(), z.unknown())),
});

type TVK = string;
type Grid = string;
enum Rarity {
  Common = 1,
  Uncommon = 2,
}

const MOTH_GROUP_ID = 114;
const taxonSchema = z.object({
  id: z.coerce.number().int().positive(),
  taxonGroup: z.coerce.number().int(),
  taxon: z.string().min(1),
  commonName: z.string().nullish(),
  synonym: z.string().nullish(),
});

export default function makeMothRows(data: unknown): TaxonRow[] {
  const moths = z
    .array(taxonSchema)
    .parse(data)
    .filter(row => row.taxonGroup === MOTH_GROUP_ID);
  const tvks = new Map(traits.map(row => [row.scientificName, row.tvk]));
  let aliasId = -1;

  return moths.flatMap(moth => {
    const row = {
      id: moth.id,
      preferredTaxaTaxonListId: moth.id,
      taxonGroupId: MOTH_GROUP_ID,
      languageIso: 'lat',
      taxon: moth.taxon,
      externalKey: tvks.get(moth.taxon),
      data: {},
    };
    const names = [...new Set([moth.commonName, moth.synonym])].filter(
      (name): name is string => !!name
    );

    // This report supplies alias text, not alias IDs. Negative keys are local only.
    const aliases = names.map(taxon => ({
      ...row,
      id: aliasId--,
      languageIso: 'eng',
      taxon,
    }));

    return [row, ...aliases];
  });
}

const make = async () => {
  dotenv.config({ path: '../../../../.env', quiet: true });

  const token = process.env.ANON_WAREHOUSE_TOKEN;
  if (!token) throw new Error('ANON_WAREHOUSE_TOKEN is missing from env.');

  const taxa: Record<string, unknown>[] = [];
  let offset = 0;

  while (true) {
    // eslint-disable-next-line no-await-in-loop
    const { data } = await axios.get<unknown>(
      `${WAREHOUSE_URL}/index.php/services/rest/reports/library/taxa/taxa_list_for_app.xml`,
      {
        params: { taxon_list_id: UKSI_LIST_ID, limit: FETCH_LIMIT, offset }, // eslint-disable-line @typescript-eslint/naming-convention
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const page = pageSchema.parse(data);

    if (!page.data.length) break;

    taxa.push(
      ...page.data.map(row =>
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [camelCase(key), value])
        )
      )
    );
    offset += page.data.length;
  }

  const species = makeMothRows(taxa);

  if (!species.length)
    throw new Error('Refusing to generate an empty checklist');

  fs.writeFileSync('./data.json', JSON.stringify(species));

  const manifestPath = '../species.json';
  const versions = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  versions.moths = Date.now();
  fs.writeFileSync(manifestPath, `${JSON.stringify(versions, null, 2)}\n`);

  const result: Record<TVK, Record<Grid, Rarity>> = {};

  mothRarity.forEach(({ tvk, sq100Km, localRarity }) => {
    result[tvk] = result[tvk] || {};
    result[tvk][sq100Km] = localRarity === 'Common' ? 1 : 2;
  });

  fs.writeFileSync('./local_rarity.json', JSON.stringify(result));

  console.log('Generated moth checklist and rarity data.');
};

if (require.main === module) {
  make().catch(error => {
    // Do not log Axios errors: they include the authentication header.
    console.error(
      axios.isAxiosError(error)
        ? `UKSI fetch failed: HTTP ${error.response?.status || 'network error'}`
        : error.message
    );
    process.exitCode = 1;
  });
}
