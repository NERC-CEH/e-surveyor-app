import { useContext } from 'react';
import { observer } from 'mobx-react';
import { Header, InfoMessage, Main, Page, useSample, useToast } from '@flumens';
import { IonItem, NavContext } from '@ionic/react';
import TaxonSearch, { type Species } from 'common/Components/TaxonSearch';
import type Occurrence from 'models/occurrence';
import type { Taxon } from 'models/occurrence';
import type Sample from 'models/sample';
import TaxonSuggestions from 'Survey/common/Components/TaxonSuggestions';
import { MachineInvolvement } from 'Survey/common/config';
import { UNKNOWN_SPECIES } from '../config';

const MothTaxonSearch = () => {
  const { subSample: sample, occurrence } = useSample<Sample, Occurrence>();
  if (!sample) throw new Error('Sub-sample is missing');

  const { goBack } = useContext(NavContext);
  const toast = useToast();

  const currentTaxon = occurrence?.data.taxon;

  const onSelect = async (taxon: Taxon) => {
    if (sample.isDisabled) return;

    try {
      if (occurrence) {
        occurrence.data.taxon = taxon;
      } else {
        const newOccurrence = sample.getSurvey().occ!.create!({ taxon });
        sample.metadata.nothingCaught = false;
        sample.occurrences.push(newOccurrence);
      }

      await sample.save();
      goBack();
    } catch (saveError) {
      toast.error(saveError);
    }
  };

  const onSpeciesSelected = (species: Species) =>
    onSelect({
      ...currentTaxon,
      ...species,
      tvk: species.tvk || '',
      probability: 1,
      machineInvolvement: MachineInvolvement.HUMAN,
    });

  return (
    <Page id="moth-taxon-search" className="theme-ecosystem">
      <Header title="Species" />
      <Main>
        <TaxonSearch list="moths" onSpeciesSelected={onSpeciesSelected}>
          <TaxonSuggestions taxon={currentTaxon} onSelect={onSelect} />
          <div className="rounded-list mx-2">
            <IonItem
              button
              lines="full"
              disabled={sample.isDisabled}
              onClick={() =>
                onSelect({
                  ...UNKNOWN_SPECIES,
                  suggestions: currentTaxon?.suggestions,
                  version: currentTaxon?.version,
                  probability: 1,
                  machineInvolvement: MachineInvolvement.HUMAN,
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

export default observer(MothTaxonSearch);
