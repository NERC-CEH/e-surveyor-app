import { useContext } from 'react';
import { observer } from 'mobx-react';
import { Button, Header, Main, Page, useSample, useToast } from '@flumens';
import { NavContext } from '@ionic/react';
import TaxonSearch from 'common/Components/TaxonSearch';
import type Occurrence from 'models/occurrence';
import type Sample from 'models/sample';
import { MachineInvolvement } from 'Survey/common/config';
import { NOT_A_BEETLE, UNKNOWN_BEETLE } from './config';

const otherChoices = [NOT_A_BEETLE, UNKNOWN_BEETLE];

type SpeciesChoice = {
  scientificName: string;
  warehouseId: number;
  tvk?: string;
};

const EditSpecies = () => {
  const { subSample, occurrence } = useSample<Sample, Occurrence>();
  if (!subSample || !occurrence) throw new Error('Beetle record is missing');

  const { goBack } = useContext(NavContext);
  const toast = useToast();
  const { isDisabled } = subSample;

  const onSelect = async (species: SpeciesChoice) => {
    if (subSample.isDisabled) return;

    occurrence.data.taxon = {
      ...species,
      probability: 1,
      machineInvolvement: MachineInvolvement.HUMAN,
      tvk: species.tvk || '',
    };

    try {
      await subSample.save();
      goBack();
    } catch (error) {
      toast.error(error);
    }
  };

  return (
    <Page id="beetle-species-search" className="theme-ecosystem">
      <Header title="Species" />
      <Main>
        <TaxonSearch list="beetles" onSpeciesSelected={onSelect} />
        <div className="list mt-4">
          {otherChoices.map(choice => (
            <Button
              key={choice.warehouseId}
              isDisabled={isDisabled}
              onPress={() => onSelect(choice)}
            >
              {choice.scientificName}
            </Button>
          ))}
        </div>
      </Main>
    </Page>
  );
};

export default observer(EditSpecies);
