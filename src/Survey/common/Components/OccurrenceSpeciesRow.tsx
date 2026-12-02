import { InfoMessage } from '@flumens';
import { IonItem } from '@ionic/react';
import type { Taxon } from 'models/occurrence';
import { MachineInvolvement } from 'Survey/common/config';
import SpeciesConfidence from './SpeciesConfidence';

type Props = {
  species?: Taxon | null;
  isDisabled: boolean;
  to: string;
  showNoIdentification?: boolean;
};

const OccurrenceSpeciesRow = ({
  species,
  isDisabled,
  to,
  showNoIdentification,
}: Props) => (
  <>
    <IonItem
      className="ps-ion-1 pe-ion-i-1 [--border-color:var(--color-divider)]"
      lines="full"
      button
      routerLink={to}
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
          <div className="italic line-clamp-1">{species?.scientificName}</div>
        </div>

        <SpeciesConfidence
          probability={species?.probability || 0}
          isHumanSelected={
            species?.machineInvolvement === MachineInvolvement.HUMAN
          }
        />
      </div>
    </IonItem>
    {showNoIdentification && (
      <InfoMessage inline color="warning">
        Sorry, we couldn't identify the species.
      </InfoMessage>
    )}
  </>
);

export default OccurrenceSpeciesRow;
