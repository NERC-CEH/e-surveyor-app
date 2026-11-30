import type { ReactNode } from 'react';
import { observer } from 'mobx-react';
import {
  bookOutline,
  openOutline,
  playCircleOutline,
  addOutline,
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Button, Main } from '@flumens';
import { IonIcon } from '@ionic/react';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import type Sample from 'models/sample';
import InfoBackgroundMessage from 'Components/InfoBackgroundMessage';
import LocationCard from 'Survey/common/Components/LocationCard';
import StarsBackground from 'Survey/common/Components/StarsBackground';
import TrapListItem from 'Survey/common/Components/TrapListItem';
import UploadedRecordInfoMessage from 'Survey/common/Components/UploadedRecordInfoMessage';
import survey from '../config';

type Props = {
  sample: Sample;
  onAddTrap: () => void;
  onTrapDelete: (trap: Sample) => void;
  repeatVisit?: ReactNode;
};

const HomeMain = ({ sample, onAddTrap, onTrapDelete, repeatVisit }: Props) => {
  const history = useHistory();
  const mainProps = useHeaderScroll();
  const { isDisabled } = sample;

  return (
    <Main {...mainProps} className="pb-ion-25">
      <StarsBackground>
        {isDisabled && <UploadedRecordInfoMessage />}
      </StarsBackground>

      <div className="list">
        <div className="card top p-0! overflow-hidden flex flex-col gap-1 bg-transparent!">
          <Button
            href="https://www.ceh.ac.uk/our-science/projects/farmer-led-moth-recording"
            prefix={<IonIcon icon={bookOutline} className="size-6" />}
            suffix={<IonIcon icon={openOutline} />}
            className="text-left bg-white!"
          >
            Project information
          </Button>
          <Button
            onPress={() =>
              history.push(`${survey.baseURL}/videos`, { fromSurvey: true })
            }
            prefix={<IonIcon icon={playCircleOutline} className="size-6" />}
            className="text-left bg-white!"
          >
            Help and how-to videos
          </Button>
        </div>

        <div className="rounded-list">
          <div className="list-divider justify-between p-2">
            <div>
              <span className="mr-2">1.</span> Site
            </div>
          </div>

          <LocationCard
            locationId={sample.data.locationId}
            isDisabled={isDisabled}
          />
        </div>

        {repeatVisit}

        {!repeatVisit && !isDisabled && (
          <Button
            color="secondary"
            prefix={<IonIcon icon={addOutline} className="size-6" />}
            onPress={onAddTrap}
            className="bg-secondary-600 mx-auto mt-5"
          >
            Add trap
          </Button>
        )}

        {!!sample.samples.length && (
          <div className="rounded-list">
            <div className="list-divider justify-between p-2">
              <div>
                <span className="mr-2">2.</span> Traps
              </div>
            </div>
            {sample.samples.map(trap => (
              <TrapListItem
                key={trap.cid}
                sample={trap}
                onTrapDelete={onTrapDelete}
              />
            ))}
          </div>
        )}

        {!repeatVisit && !sample.samples.length && (
          <InfoBackgroundMessage>
            Your trap list is empty. Tap Add trap to start recording moths.
          </InfoBackgroundMessage>
        )}
      </div>
    </Main>
  );
};

export default observer(HomeMain);
