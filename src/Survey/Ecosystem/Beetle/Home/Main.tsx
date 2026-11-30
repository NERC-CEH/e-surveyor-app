import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react';
import { bookOutline, openOutline, playCircleOutline } from 'ionicons/icons';
import { Block, Button, Main, MenuAttrItemFromModel } from '@flumens';
import { IonIcon } from '@ionic/react';
import beetleIcon from 'common/images/beetle.svg';
import Sample from 'models/sample';
import LocationCard from 'Survey/common/Components/LocationCard';
import BeetleGuide from '../common/BeetleGuide';
import {
  fieldNameAttr,
  farmNameAttr,
  trapDaysAttr,
  fieldCropAttr,
  fieldCropOtherValue,
  fieldCropOtherAttr,
  fieldMarginsAttr,
  fieldMarginsHabitatAttr,
  fieldTillageAttr,
  fieldTillageOtherValue,
  fieldTillageOtherAttr,
  fieldNonCropHabitatsAttr,
  fieldNonCropHabitatsOtherAttr,
  fieldInsecticidesAttr,
  fieldHerbicidesAttr,
  fieldUndersowingAttr,
  fieldCompanionCroppingAttr,
  fieldIntercroppingAttr,
  fieldNonCropHabitatsOtherValue,
  SBIAttr,
} from '../config';

type Props = {
  sample: Sample;
  repeatVisit?: ReactNode;
};

const MainComponent = ({ sample, repeatVisit }: Props) => {
  const [showGuide, setShowGuide] = useState(false);

  const { isDisabled } = sample;

  const recordAttrs = {
    record: sample.data,
    isDisabled,
  };

  return (
    <>
      <Main>
        <div className="mx-auto my-5 flex max-w-2xl flex-col gap-1">
          <Button
            href="https://www.youtube.com/watch?v=UVC_VykDy2o"
            prefix={<IonIcon icon={playCircleOutline} className="size-6" />}
            suffix={<IonIcon icon={openOutline} />}
            className="mx-3 text-left bg-white!"
          >
            Pitfall trap setup video
          </Button>
          <Button
            href="https://www.rothamsted.ac.uk/sites/default/files/How%20to%20pitfall%20trap%20on%20your%20farm.pdf"
            prefix={<IonIcon icon={bookOutline} className="size-6" />}
            suffix={<IonIcon icon={openOutline} />}
            className="mx-3 text-left bg-white!"
          >
            Guidance documents
          </Button>
          <Button
            prefix={<IonIcon icon={beetleIcon} className="size-6" />}
            className="mx-3 text-left"
            onPress={() => setShowGuide(true)}
          >
            Carabid identification guide
          </Button>
        </div>

        <div className="m-2.5 list">
          <div className="rounded-list">
            <div className="list-divider p-2">Site</div>
            <LocationCard
              locationId={sample.data.locationId}
              isDisabled={isDisabled}
            />
          </div>

          {repeatVisit}

          <div className="rounded-list">
            <div className="list-divider">Details</div>
            <MenuAttrItemFromModel attr="date" model={sample} lines="full" />
            <Block block={farmNameAttr} {...recordAttrs} />
            <Block block={SBIAttr} {...recordAttrs} />
            <Block block={trapDaysAttr} {...recordAttrs} />
          </div>

          <div className="rounded-list">
            <div className="list-divider">Field</div>
            <Block block={fieldNameAttr} {...recordAttrs} />
            <Block block={fieldCropAttr} {...recordAttrs} />
            {sample.data[fieldCropAttr.id] === fieldCropOtherValue && (
              <Block block={fieldCropOtherAttr} {...recordAttrs} />
            )}
            <Block block={fieldMarginsAttr} {...recordAttrs} />
            <Block block={fieldMarginsHabitatAttr} {...recordAttrs} />
            <Block block={fieldTillageAttr} {...recordAttrs} />
            {sample.data[fieldTillageAttr.id] === fieldTillageOtherValue && (
              <Block block={fieldTillageOtherAttr} {...recordAttrs} />
            )}

            <Block block={fieldNonCropHabitatsAttr} {...recordAttrs} />
            {sample.data[fieldNonCropHabitatsAttr.id]?.includes(
              fieldNonCropHabitatsOtherValue
            ) && (
              <Block block={fieldNonCropHabitatsOtherAttr} {...recordAttrs} />
            )}

            <Block block={fieldInsecticidesAttr} {...recordAttrs} />
            <Block block={fieldHerbicidesAttr} {...recordAttrs} />
            <Block block={fieldUndersowingAttr} {...recordAttrs} />
            <Block block={fieldCompanionCroppingAttr} {...recordAttrs} />
            <Block block={fieldIntercroppingAttr} {...recordAttrs} />
          </div>
        </div>
      </Main>

      <BeetleGuide isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
};

export default observer(MainComponent);
