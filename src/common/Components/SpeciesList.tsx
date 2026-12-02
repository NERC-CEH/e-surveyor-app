import { useEffect } from 'react';
import { observer } from 'mobx-react';
import clsx from 'clsx';
import { useLoader } from '@flumens';
import SpeciesCard from 'common/Components/SpeciesCard';
import type { Suggestion, Taxon } from 'models/occurrence';
import { MachineInvolvement } from 'Survey/common/config';

const isDisplayableSuggestion = (suggestion: Suggestion) =>
  suggestion.probability > 0.01;

export const hasSpeciesSuggestions = (taxon?: Taxon) =>
  taxon?.suggestions?.some(isDisplayableSuggestion) ?? false;

type Props = {
  isIdentifying?: boolean;
  taxon?: Taxon;
  className?: string;
  suggestionsOnly?: boolean;
  onSelect?: (sp: Suggestion) => void;
};

const EditSpeciesMain = ({
  isIdentifying,
  taxon,
  className,
  suggestionsOnly,
  onSelect,
}: Props) => {
  const loader = useLoader();

  useEffect(() => {
    if (!loader) return;

    if (isIdentifying) {
      loader.show('Please wait...');
      return;
    }

    loader.hide();
  }, [loader, isIdentifying]);

  const getSelectedSpecies = () => {
    if (!taxon) return null;

    const setByUser =
      taxon.machineInvolvement === MachineInvolvement.HUMAN ||
      taxon.machineInvolvement ===
        MachineInvolvement.HUMAN_ACCEPTED_PREFERRED ||
      taxon.machineInvolvement ===
        MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED;

    const selectedSpeciesByUser =
      setByUser ||
      (!taxon.images &&
        taxon.machineInvolvement !== MachineInvolvement.MACHINE);

    return (
      <SpeciesCard
        species={taxon}
        selectedSpeciesByUser={selectedSpeciesByUser}
      />
    );
  };

  const getAIResults = () => {
    const getSpeciesCard = (sp: Suggestion) => {
      const onSelectWrap = () => onSelect?.(sp);

      const suggestionAsTaxon: Taxon = {
        ...sp,
        commonName: sp.commonNames[0],
      };

      return (
        <SpeciesCard
          key={sp.warehouseId}
          species={suggestionAsTaxon}
          onSelect={onSelect ? onSelectWrap : undefined}
        />
      );
    };

    return (taxon?.suggestions || [])
      .filter(
        sp =>
          isDisplayableSuggestion(sp) &&
          (suggestionsOnly || sp.scientificName !== taxon?.scientificName)
      )
      .map(getSpeciesCard);
  };

  const suggestions = getAIResults();
  if (suggestionsOnly && !suggestions.length) return null;

  if (!isIdentifying && !taxon)
    return <div className="p-3">Sorry, we couldn't find any species.</div>;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      {taxon && (
        <div className={clsx('divide-y divide-neutral-300', className)}>
          {!suggestionsOnly && getSelectedSpecies()}
          {suggestions}
        </div>
      )}
    </div>
  );
};

export default observer(EditSpeciesMain);
