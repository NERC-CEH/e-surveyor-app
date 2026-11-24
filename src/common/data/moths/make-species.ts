/* eslint-disable import-x/no-extraneous-dependencies */
import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs';
import { camelCase } from 'lodash';
import { z } from 'zod';
import { makeSpeciesIndex } from './species';

dotenv.config({ path: '../../../../.env', quiet: true });

const UKSI_LIST_ID = 15;
const FETCH_LIMIT = 50000;
const WAREHOUSE_URL = 'https://warehouse1.indicia.org.uk';
const pageSchema = z.object({
  data: z.array(z.record(z.string(), z.unknown())),
});

const make = async () => {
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

  const index = makeSpeciesIndex(taxa);

  if (!index.scientificNames.length)
    throw new Error('No moths found in the UKSI list.');

  fs.writeFileSync('./index.json', JSON.stringify(index));
  console.log(`Generated moth index from ${taxa.length} UKSI taxa.`);
};

make().catch(error => {
  // Do not log Axios errors: they include the authentication header.
  console.error(
    axios.isAxiosError(error)
      ? `UKSI fetch failed: HTTP ${error.response?.status || 'network error'}`
      : error.message
  );
  process.exitCode = 1;
});
