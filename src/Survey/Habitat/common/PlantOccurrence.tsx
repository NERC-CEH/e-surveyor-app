import { useContext } from 'react';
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
  useAlert,
  useSample,
} from '@flumens';
import { NavContext } from '@ionic/react';
import type Occurrence from 'models/occurrence';
import type Sample from 'models/sample';
import PhotoPicker from 'Components/PhotoPickers/PhotoPicker';
import OccurrenceSpeciesRow from 'Survey/common/Components/OccurrenceSpeciesRow';
import { commentAttr, countAttr, coverAttr } from './plantDetails';

const EditSpecies = () => {
  const { occurrence } = useSample<Sample, Occurrence>();
  const { url } = useRouteMatch();
  const { goBack } = useContext(NavContext);
  const alert = useAlert();
  const toast = useToast();

  const identifySpecies = async () => {
    if (!occurrence) return;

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

  const showDeleteConfirmation = () => {
    if (!occurrence || occurrence.isDisabled) return;

    alert({
      header: 'Delete plant record?',
      message: 'This will delete the record and its photos from this survey.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          role: 'destructive',
          handler: async () => {
            try {
              await occurrence.destroy();
              goBack();
            } catch (error) {
              toast.error(error);
            }
          },
        },
      ],
    });
  };

  const species = occurrence?.getSpecies();
  const recordAttrs = {
    record: occurrence?.data,
    isDisabled: occurrence?.isDisabled,
  };

  return (
    <Page id="species-profile" className="theme-habitat">
      <Header title="Plant" />
      <Main id="edit-species">
        {/* Deletion removes the occurrence before navigation. */}
        {occurrence && (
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
                showNoIdentification={!species && !occurrence.isIdentifying}
                isDisabled={occurrence.isDisabled || occurrence.isIdentifying}
                to={`${url}/taxon`}
              />
              <Block block={countAttr} {...recordAttrs} />
              <Block block={coverAttr} {...recordAttrs} />
              <Block block={commentAttr} {...recordAttrs} />
            </div>

            {!occurrence.isDisabled && (
              <Button
                color="danger"
                className="mx-auto mt-10 w-fit px-5 shadow-md"
                onPress={showDeleteConfirmation}
              >
                Delete
              </Button>
            )}
          </div>
        )}
      </Main>
    </Page>
  );
};

export default observer(EditSpecies);
