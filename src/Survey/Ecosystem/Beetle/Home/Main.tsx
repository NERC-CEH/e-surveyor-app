import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react';
import {
  addOutline,
  bookOutline,
  openOutline,
  playCircleOutline,
} from 'ionicons/icons';
import { Button, Main } from '@flumens';
import { IonIcon } from '@ionic/react';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import beetleIcon from 'common/images/beetle.svg';
import { byDate } from 'models/collections/samples';
import Sample from 'models/sample';
import InfoBackgroundMessage from 'Components/InfoBackgroundMessage';
import LocationCard from 'Survey/common/Components/LocationCard';
import StarsBackground from 'Survey/common/Components/StarsBackground';
import TrapListItem from 'Survey/common/Components/TrapListItem';
import UploadedRecordInfoMessage from 'Survey/common/Components/UploadedRecordInfoMessage';
import BeetleGuide from '../common/BeetleGuide';

type Props = {
  sample: Sample;
  repeatVisit?: ReactNode;
  onAddTrap: () => void;
  onTrapDelete: (trap: Sample) => void;
};

const MainComponent = ({
  sample,
  repeatVisit,
  onAddTrap,
  onTrapDelete,
}: Props) => {
  const [showGuide, setShowGuide] = useState(false);
  const mainProps = useHeaderScroll();

  const { isDisabled } = sample;
  const traps = sample.samples.slice().sort(byDate);

  return (
    <>
      <Main {...mainProps} className="pb-ion-25">
        <StarsBackground>
          {isDisabled && <UploadedRecordInfoMessage />}
        </StarsBackground>

        <div className="list">
          <div className="card top p-0! overflow-hidden flex flex-col gap-1 bg-transparent!">
            <Button
              href="https://www.youtube.com/watch?v=UVC_VykDy2o"
              prefix={<IonIcon icon={playCircleOutline} className="size-6" />}
              suffix={<IonIcon icon={openOutline} />}
              className="text-left bg-white!"
            >
              Pitfall trap setup video
            </Button>
            <Button
              href="https://www.rothamsted.ac.uk/sites/default/files/How%20to%20pitfall%20trap%20on%20your%20farm.pdf"
              prefix={<IonIcon icon={bookOutline} className="size-6" />}
              suffix={<IonIcon icon={openOutline} />}
              className="text-left bg-white!"
            >
              Guidance documents
            </Button>
            <Button
              prefix={<IonIcon icon={beetleIcon} className="size-6" />}
              className="text-left bg-white!"
              onPress={() => setShowGuide(true)}
            >
              Carabid identification guide
            </Button>
          </div>

          <div className="rounded-list">
            <div className="list-divider p-2 justify-start">
              <span className="mr-2">1.</span> Site
            </div>
            <LocationCard
              locationId={sample.data.locationId}
              isDisabled={isDisabled}
            />
          </div>

          {repeatVisit}

          {!repeatVisit && !isDisabled && (
            <Button
              onPress={onAddTrap}
              color="secondary"
              prefix={<IonIcon icon={addOutline} className="size-6" />}
              className="bg-secondary-600 mx-auto mt-5"
            >
              Add trap
            </Button>
          )}

          {!!traps.length && (
            <div className="rounded-list">
              <div className="list-divider justify-between p-2">
                <div>
                  <span className="mr-2">2.</span> Traps
                </div>
                <div>{traps.length}</div>
              </div>
              {traps.map(trap => (
                <TrapListItem
                  key={trap.cid}
                  sample={trap}
                  onTrapDelete={onTrapDelete}
                />
              ))}
            </div>
          )}

          {!repeatVisit && !traps.length && (
            <InfoBackgroundMessage>
              You have not added any traps yet.
            </InfoBackgroundMessage>
          )}
        </div>
      </Main>

      <BeetleGuide isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
};

export default observer(MainComponent);
