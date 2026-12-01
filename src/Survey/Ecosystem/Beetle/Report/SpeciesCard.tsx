import { Badge } from '@flumens';
import beetleTraits from 'common/data/cacheRemote/beetles.json';
import type { SpeciesSummary } from './summarise';

const traitsBySpecies = new Map(
  beetleTraits.map(traits => [traits.scientificName, traits])
);

type Props = {
  species: SpeciesSummary;
  onViewPhoto: (photo: string) => void;
};

const SpeciesCard = ({ species, onViewPhoto }: Props) => {
  const { taxon, count, photo, sizes, traps } = species;
  const { commonName, scientificName } = taxon;
  const traits = traitsBySpecies.get(scientificName);
  const sizeMix = [...sizes].map(([size, n]) => `${size} ×${n}`).join(', ');
  const trapCounts = [...traps]
    .map(([number, n]) => `Trap ${number}: ${n}`)
    .join(' · ');

  return (
    <article className="rounded-list flex flex-col gap-3 p-3">
      <div className="flex items-center gap-4">
        {photo && (
          <button
            type="button"
            className="list-avatar"
            onClick={() => onViewPhoto(photo)}
            aria-label={`View photo of ${commonName || scientificName}`}
          >
            <img src={photo} alt="" className="size-full object-cover" />
          </button>
        )}
        <div className="flex-1">
          {commonName && <h4 className="font-semibold">{commonName}</h4>}
          <p className="italic">{scientificName}</p>
        </div>
        <Badge className="text-lg">{String(count)}</Badge>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md bg-neutral-50 p-2 text-sm">
        <dt className="font-semibold">Sizes</dt>
        <dd>
          {sizeMix}
          {traits?.size && <span> (typical {traits.size})</span>}
        </dd>
        <dt className="font-semibold">Eats</dt>
        <dd>{traits?.predation || '—'}</dd>
        <dt className="font-semibold">Active</dt>
        <dd>{traits?.activity || '—'}</dd>
      </dl>
      <p className="text-sm">{trapCounts}</p>
    </article>
  );
};

export default SpeciesCard;
