import { toJS } from 'mobx';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import {
  Page,
  Header,
  useToast,
  device,
  Main,
  Button,
  Block,
  useSample,
} from '@flumens';
import type Occurrence from 'models/occurrence';
import type { Suggestion } from 'models/occurrence';
import type Sample from 'models/sample';
import PhotoPicker from 'Components/PhotoPickers/PhotoPicker';
import SpeciesList from 'Components/SpeciesList';
import OccurrenceSpeciesRow from 'Survey/common/Components/OccurrenceSpeciesRow';
import { MachineInvolvement } from 'Survey/common/config';
import { commentAttr, countAttr, coverAttr } from './plantDetails';

const EditSpecies = () => {
  const { sample, occurrence } = useSample<Sample, Occurrence>();
  if (!sample) throw new Error('Sample is missing');
  if (!occurrence) throw new Error('Occurrence is missing');

  const { url } = useRouteMatch();
  const toast = useToast();
  const species = occurrence.getSpecies();

  const identifySpecies = async () => {
    if (!device.isOnline) {
      toast.warn("Sorry, looks like you're offline.", { position: 'bottom' });
      return;
    }

    try {
      await occurrence.identify();
    } catch (error) {
      toast.error(error, {
        position: 'bottom',
      });
    }
  };

  const onSelect = async (selected: Suggestion) => {
    const { commonNames, ...suggestion } = toJS(selected);
    const suggestions = occurrence.data.taxon?.suggestions;
    const topSuggestion = suggestions?.[0];
    const isTopSuggestion =
      topSuggestion?.scientificName === suggestion.scientificName;

    const machineInvolvement = isTopSuggestion
      ? MachineInvolvement.HUMAN_ACCEPTED_PREFERRED
      : MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED;

    occurrence.data.taxon = {
      ...suggestion,
      suggestions,
      commonName: commonNames?.[0],
      machineInvolvement,
      probability: 1,
    };
  };

  const recordAttrs = {
    record: occurrence.data,
    isDisabled: occurrence.isDisabled,
  };

  return (
    <Page id="species-profile" className="theme-habitat">
      <Header title="Plant" />
      <Main id="edit-species">
        <div className="flex flex-col gap-4 m-3">
          <div className="max-w-xl rounded-list rounded-lg overflow-hidden">
            <div className="list-divider flex items-center justify-between">
              <div>
                <span className="mr-2">1.</span> Photos
              </div>
              {!occurrence.isDisabled && (
                <Button
                  className="px-2 py-1 text-sm"
                  onPress={identifySpecies}
                  isDisabled={
                    !occurrence.media.length || occurrence.isIdentifying
                  }
                >
                  {occurrence.isIdentifying ? 'Identifying…' : 'Re-identify'}
                </Button>
              )}
            </div>
            <PhotoPicker model={occurrence} allowToCrop />
          </div>

          <div className="max-w-xl rounded-list rounded-lg overflow-hidden border border-neutral-300">
            <div className="list-divider justify-start">
              <span className="mr-2">2.</span> Details
            </div>
            <OccurrenceSpeciesRow
              species={species}
              isDisabled={occurrence.isDisabled || occurrence.isIdentifying}
              to={`${url}/taxon`}
            />
            <Block block={countAttr} {...recordAttrs} />
            <Block block={coverAttr} {...recordAttrs} />
            <Block block={commentAttr} {...recordAttrs} />
          </div>

          <div className="max-w-xl rounded-list rounded-lg overflow-hidden border border-neutral-300">
            <div className="list-divider justify-start">
              <span className="mr-2">3.</span> Suggestions
            </div>
            <SpeciesList
              suggestionsOnly
              isDisabled={occurrence.isDisabled}
              isIdentifying={occurrence.isIdentifying}
              taxon={species}
              onSelect={onSelect}
            />
          </div>
        </div>
      </Main>
    </Page>
  );
};

export default observer(EditSpecies);
