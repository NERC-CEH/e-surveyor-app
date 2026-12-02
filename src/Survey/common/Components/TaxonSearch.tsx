import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import { Page, Main, Header, InfoMessage, useSample, useToast } from '@flumens';
import { IonItem, NavContext } from '@ionic/react';
import TaxonSearch, { type Species } from 'common/Components/TaxonSearch';
import type Occurrence from 'models/occurrence';
import type { Taxon } from 'models/occurrence';
import Sample from 'models/sample';
import { MachineInvolvement } from 'Survey/common/config';
import TaxonSuggestions from './TaxonSuggestions';

// UKSI Plantae (kingdom): records a plant without asserting a species ID.
const UNKNOWN_PLANT: Taxon = {
  warehouseId: 125442,
  scientificName: 'Plantae',
  commonName: 'Unknown',
  tvk: 'NBNSYS0100004757',
  probability: 1,
  machineInvolvement: MachineInvolvement.HUMAN,
};

const Controller = () => {
  const { sample, subSample, occurrence } = useSample<Sample, Occurrence>();
  const { params } = useRouteMatch<{ occId?: string }>();
  if (!sample) throw new Error('Sample is missing');
  if (params.occId && !occurrence) throw new Error('Occurrence is missing');

  const { goBack } = useContext(NavContext);
  const toast = useToast();
  const model = subSample || sample;
  const currentTaxon = occurrence?.getSpecies();

  const transformUKSIToAppTaxon = (taxon: Species): Taxon => ({
    commonName: taxon.commonName || '',
    scientificName: taxon.scientificName,
    warehouseId: taxon.warehouseId,
    machineInvolvement: MachineInvolvement.HUMAN,
    images: [],
    probability: 1,
    tvk: taxon.tvk || '',
  });

  const onSelect = async (taxon: Taxon) => {
    if (model.isDisabled) return;

    if (occurrence) {
      occurrence.data.taxon = taxon;
    } else {
      const newOccurrence = model.getSurvey().occ!.create!({ taxon });
      newOccurrence.data.taxon = taxon;
      model.occurrences.push(newOccurrence);
    }

    try {
      await model.save();
      goBack();
    } catch (error) {
      toast.error(error);
    }
  };

  const onSpeciesSelected = (taxon: Species) =>
    onSelect({ ...currentTaxon, ...transformUKSIToAppTaxon(taxon) });

  return (
    <Page id="taxon-search" className="theme-habitat">
      <Header title="Species" />
      <Main>
        <TaxonSearch onSpeciesSelected={onSpeciesSelected}>
          <TaxonSuggestions taxon={currentTaxon} onSelect={onSelect} />
          <div className="rounded-list mx-2">
            <IonItem
              button
              lines="full"
              disabled={model.isDisabled}
              onClick={() =>
                onSelect({
                  ...UNKNOWN_PLANT,
                  suggestions: currentTaxon?.suggestions,
                  version: currentTaxon?.version,
                })
              }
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

export default observer(Controller);
