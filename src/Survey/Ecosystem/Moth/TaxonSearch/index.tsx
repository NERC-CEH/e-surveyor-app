import { useContext } from 'react';
import { observer } from 'mobx-react';
import { Header, Main, Page, useSample, useToast } from '@flumens';
import { NavContext } from '@ionic/react';
import TaxonSearch, {
  type Species,
  type SpeciesList,
} from 'common/Components/TaxonSearch';
import mothSpecies from 'common/data/moths/index.json';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import { MachineInvolvement } from 'Survey/common/config';

const MothTaxonSearch = () => {
  const { subSample: sample, occurrence } = useSample<Sample, Occurrence>();
  if (!sample) throw new Error('Sub-sample is missing');

  const { goBack } = useContext(NavContext);
  const toast = useToast();

  const onSpeciesSelected = async (species: Species) => {
    if (sample.isDisabled) return;

    try {
      const taxon = {
        ...species,
        tvk: species.tvk || '',
        probability: 1,
        machineInvolvement: MachineInvolvement.HUMAN,
      };

      if (occurrence) {
        occurrence.data.taxon = taxon;
      } else {
        const newOccurrence = sample.getSurvey().occ!.create!({ taxon });
        sample.occurrences.push(newOccurrence);
      }

      await sample.save();
      goBack();
    } catch (saveError) {
      toast.error(saveError);
    }
  };

  return (
    <Page id="moth-taxon-search" className="theme-ecosystem">
      <Header title="Species" />
      <Main>
        <TaxonSearch
          species={mothSpecies as SpeciesList}
          onSpeciesSelected={onSpeciesSelected}
        />
      </Main>
    </Page>
  );
};

export default observer(MothTaxonSearch);
