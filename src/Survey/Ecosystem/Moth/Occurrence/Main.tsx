import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router';
import { Block, Main, Button } from '@flumens';
import { IonItem } from '@ionic/react';
import Occurrence from 'models/occurrence';
import PhotoPicker from 'Components/PhotoPickers/PhotoPicker';
import SpeciesConfidence from 'Survey/common/Components/SpeciesConfidence';
import {
  MachineInvolvement,
  occurrenceAbundanceAttr,
} from 'Survey/common/config';

type Props = {
  occurrence: Occurrence;
  isDisabled: boolean;
  onDelete: () => void;
  onPhotosChange: () => void;
  onReidentify: () => void;
};

const OccurrenceMain = ({
  occurrence,
  isDisabled,
  onDelete,
  onPhotosChange,
  onReidentify,
}: Props) => {
  const { url } = useRouteMatch();
  const species = occurrence.getSpecies();

  const recordAttrs = { isDisabled, record: occurrence.data };

  return (
    <Main className="relative">
      <div className="mt-2 flex flex-col pb-5">
        <div className="list gap-4">
          <div className="rounded-list rounded-lg overflow-hidden">
            <div className="list-divider flex items-center justify-between">
              <span>Photos</span>
              {!isDisabled && (
                <Button
                  className="px-2 py-1 text-sm"
                  onPress={onReidentify}
                  isDisabled={
                    !occurrence.media.length || occurrence.isIdentifying
                  }
                >
                  {occurrence.isIdentifying ? 'Identifying…' : 'Re-identify'}
                </Button>
              )}
            </div>
            <PhotoPicker model={occurrence} onChange={onPhotosChange} />
          </div>

          <div className="rounded-list rounded-lg overflow-hidden">
            <IonItem
              className="ps-ion-1 pe-ion-i-1"
              lines="full"
              button
              routerLink={`${url}/species`}
              disabled={isDisabled}
              detail={false}
              aria-label="Select species"
            >
              <div className="flex gap-2 w-full items-center">
                <div className="flex flex-col flex-1 min-w-0 py-2 pl-3">
                  {(species?.commonName || !species?.scientificName) && (
                    <div className="font-semibold line-clamp-1">
                      {species?.commonName || 'Select species'}
                    </div>
                  )}
                  <div className="italic line-clamp-1">
                    {species?.scientificName}
                  </div>
                </div>

                <SpeciesConfidence
                  probability={species?.probability || 0}
                  isHumanSelected={
                    species?.machineInvolvement === MachineInvolvement.HUMAN
                  }
                />
              </div>
            </IonItem>

            <Block block={occurrenceAbundanceAttr} {...recordAttrs} />
          </div>
        </div>

        {!isDisabled && (
          <Button
            color="danger"
            className="mx-auto mt-10 w-fit px-5 shadow-md"
            onPress={onDelete}
          >
            Delete
          </Button>
        )}
      </div>
    </Main>
  );
};

export default observer(OccurrenceMain);
