import { eq } from 'drizzle-orm';
import type { SearchResult } from '@flumens/models/dist/Stores/Indicia/Taxa';
import { taxaStore } from 'models/store';
import { ensureChecklistReady, type Checklist } from 'helpers/preloadTaxa';

export type Species = Omit<SearchResult, 'data' | 'externalKey'> & {
  tvk?: string;
  frequency?: number;
  difficulty?: number;
  isRecorded?: boolean;
};

export default async function searchTaxa(
  searchPhrase: string,
  list: Checklist
): Promise<Species[]> {
  await ensureChecklistReady(list);

  const results = await taxaStore.search({
    searchPhrase,
    language: 'eng',
    maxResults: 300,
    where: table => eq(table.list_cid, list),
  });

  return results
    .map(({ data, externalKey, warehouseId, ...row }) => ({
      ...row,
      warehouseId: warehouseId < 0 ? row.preferredId! : warehouseId,
      tvk: externalKey,
      frequency:
        typeof data?.frequency === 'number' ? data.frequency : undefined,
      difficulty:
        typeof data?.difficulty === 'number' ? data.difficulty : undefined,
    }))
    .sort((a, b) => (b.frequency ?? -1) - (a.frequency ?? -1));
}
