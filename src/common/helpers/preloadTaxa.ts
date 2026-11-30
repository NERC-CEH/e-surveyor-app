import versions from 'common/data/species.json';
import { taxaStore } from 'models/store';

const PRELOAD_DELAY_MS = 4_000;

export type Checklist = keyof typeof versions;
const installs: Partial<Record<Checklist, Promise<void>>> = {};

export function ensureChecklistReady(list: Checklist) {
  const generatedAt = versions[list];
  installs[list] ??= taxaStore
    .preloadList(list, generatedAt, async () => {
      const response = await fetch(
        `/assets/taxa/${list}/data.json?v=${generatedAt}`
      );

      if (!response.ok)
        throw new Error(`Cannot load ${list} list: ${response.status}`);

      return response.json();
    })
    .catch(error => {
      // A later search can retry a failed background import.
      delete installs[list];
      console.error(`Failed to preload ${list} checklist`, error);
    });

  return installs[list];
}

export default function preloadTaxa() {
  setTimeout(() => {
    (Object.keys(versions) as Checklist[]).forEach(ensureChecklistReady);
  }, PRELOAD_DELAY_MS);
}
