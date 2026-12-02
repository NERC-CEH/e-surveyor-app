import { useContext, useEffect } from 'react';
import { observer } from 'mobx-react';
import clsx from 'clsx';
import { searchOutline } from 'ionicons/icons';
import { useRouteMatch } from 'react-router-dom';
import { Button, useLoader } from '@flumens';
import { IonIcon, NavContext } from '@ionic/react';
import SpeciesCard from 'common/Components/SpeciesCard';
import type { Suggestion, Taxon } from 'models/occurrence';
import { MachineInvolvement } from 'Survey/common/config';

type Props = {
  isDisabled?: boolean;
  isIdentifying?: boolean;
  taxon?: Taxon;
  className?: string;
  suggestionsOnly?: boolean;
  onSelect?: (sp: Suggestion) => void;
};

const EditSpeciesMain = ({
  isDisabled: isDisabledProp,
  isIdentifying,
  taxon,
  className,
  suggestionsOnly,
  onSelect,
}: Props) => {
  const { navigate } = useContext(NavContext);
  const match = useRouteMatch();
  const loader = useLoader();

  const isDisabled = !onSelect || isDisabledProp;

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
          onSelect={!isDisabled ? onSelectWrap : undefined}
        />
      );
    };

    if (!taxon?.suggestions) return [];

    return taxon.suggestions
      .filter(
        sp =>
          sp.probability > 0.01 && sp.scientificName !== taxon.scientificName
      )
      .map(getSpeciesCard);
  };

  const navigateToSearch = () => navigate(`${match.url}/taxon`);

  if (!isIdentifying && !taxon)
    return <div className="p-3">Sorry, we couldn't find any species.</div>;

  const suggestions = getAIResults();

  if (suggestionsOnly && taxon && !suggestions.length)
    return <div className="p-3">No other suggestions.</div>;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      {taxon && (
        <div className={clsx('divide-y divide-neutral-300', className)}>
          {!suggestionsOnly && getSelectedSpecies()}
          {suggestions}
        </div>
      )}

      {!suggestionsOnly && !isDisabled && (
        <Button
          onPress={navigateToSearch}
          className="border-0 border-t rounded-none"
          prefix={<IonIcon className="size-6" src={searchOutline} />}
        >
          Search Species
        </Button>
      )}
    </div>
  );
};

export default observer(EditSpeciesMain);
