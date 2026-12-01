import type { Taxon } from 'models/occurrence';
import type Sample from 'models/sample';
import { occurrenceAbundanceAttr } from 'Survey/common/config';
import { NOT_A_BEETLE, UNKNOWN_BEETLE, beetleSizeAttr } from '../config';

export type SpeciesSummary = {
  taxon: Taxon;
  count: number;
  photo?: string;
  sizes: Map<string, number>;
  traps: Map<number, number>;
};

export default function summarise(traps: Sample[]) {
  const species = new Map<number, SpeciesSummary>();
  const disturbedTraps: number[] = [];
  let individuals = 0;
  let unidentified = 0;
  let excluded = 0;
  let emptyTraps = 0;

  traps.forEach((trap, index) => {
    const number = index + 1;
    const { nothingCaught, trapDisturbance } = trap.metadata;

    if (nothingCaught && !trap.occurrences.length) emptyTraps += 1;

    if (trapDisturbance && !['no', 'not-recorded'].includes(trapDisturbance)) {
      disturbedTraps.push(number);
    }

    trap.occurrences.forEach(occurrence => {
      const { taxon } = occurrence.data;
      const count = occurrence.data[occurrenceAbundanceAttr.id] ?? 1;

      if (taxon?.warehouseId === NOT_A_BEETLE.warehouseId) {
        excluded += count;
        return;
      }

      individuals += count;

      if (
        !taxon?.warehouseId ||
        taxon.warehouseId === UNKNOWN_BEETLE.warehouseId
      ) {
        unidentified += count;
        return;
      }

      const entry = species.get(taxon.warehouseId) ?? {
        taxon,
        count: 0,
        sizes: new Map<string, number>(),
        traps: new Map<number, number>(),
      };
      entry.photo ||= occurrence.media[0]?.getURL();
      entry.count += count;
      entry.traps.set(number, (entry.traps.get(number) ?? 0) + count);

      const size =
        beetleSizeAttr.choices.find(
          choice => choice.dataName === occurrence.metadata[beetleSizeAttr.id]
        )?.title ?? 'Size not recorded';
      entry.sizes.set(size, (entry.sizes.get(size) ?? 0) + count);

      species.set(taxon.warehouseId, entry);
    });
  });

  return {
    individuals,
    unidentified,
    excluded,
    emptyTraps,
    disturbedTraps,
    species: [...species.values()].sort((a, b) => b.count - a.count),
  };
}
