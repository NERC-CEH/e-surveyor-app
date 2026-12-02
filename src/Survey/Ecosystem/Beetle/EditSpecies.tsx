import { useContext } from 'react';
import { observer } from 'mobx-react';
import { Header, InfoMessage, Main, Page, useSample, useToast } from '@flumens';
import { IonItem, NavContext } from '@ionic/react';
import TaxonSearch from 'common/Components/TaxonSearch';
import type Occurrence from 'models/occurrence';
import type { Taxon } from 'models/occurrence';
import type Sample from 'models/sample';
import TaxonSuggestions from 'Survey/common/Components/TaxonSuggestions';
import { MachineInvolvement } from 'Survey/common/config';
import { NOT_A_BEETLE, UNKNOWN_BEETLE } from './config';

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
  const currentTaxon = occurrence.data.taxon;

  const saveTaxon = async (taxon: Taxon) => {
    if (subSample.isDisabled) return;

    occurrence.data.taxon = taxon;

    try {
      await subSample.save();
      goBack();
    } catch (error) {
      toast.error(error);
    }
  };

  const onSelect = (species: SpeciesChoice) =>
    saveTaxon({
      ...currentTaxon,
      ...species,
      probability: 1,
      machineInvolvement: MachineInvolvement.HUMAN,
      tvk: species.tvk || '',
    });

  return (
    <Page id="beetle-species-search" className="theme-ecosystem">
      <Header title="Species" />
      <Main>
        <TaxonSearch list="beetles" onSpeciesSelected={onSelect}>
          <TaxonSuggestions taxon={currentTaxon} onSelect={saveTaxon} />
          <div className="rounded-list mx-2">
            <IonItem
              button
              disabled={subSample.isDisabled}
              onClick={() => onSelect(NOT_A_BEETLE)}
            >
              {NOT_A_BEETLE.scientificName}
            </IonItem>
            <IonItem
              button
              lines="full"
              disabled={subSample.isDisabled}
              onClick={() => onSelect(UNKNOWN_BEETLE)}
            >
              Unknown species
            </IonItem>
            <InfoMessage inline>
              Your record stays unidentified, with its photos available for
              verifiers to check after upload.
            </InfoMessage>
          </div>
        </TaxonSearch>
      </Main>
    </Page>
  );
};

export default observer(EditSpecies);
