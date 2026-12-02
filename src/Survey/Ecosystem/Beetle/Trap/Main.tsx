import { useState, useContext } from 'react';
import { observer } from 'mobx-react';
import {
  bookOutline,
  cameraOutline,
  locationOutline,
  openOutline,
} from 'ionicons/icons';
import { useRouteMatch } from 'react-router';
import {
  Block,
  Button,
  InfoMessage,
  Main,
  MenuAttrItem,
  type ChoiceValues,
} from '@flumens';
import { IonIcon, NavContext } from '@ionic/react';
import InfoBackgroundMessage from 'common/Components/InfoBackgroundMessage';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import beetleIcon from 'common/images/beetle.svg';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import PhotoPicker from 'Components/PhotoPickers/PhotoPicker';
import GridRefValue from 'Survey/common/Components/GridRefValue';
import MenuDateAttr from 'Survey/common/Components/MenuDateAttr';
import SpeciesList from 'Survey/common/Components/SpeciesList';
import StarsBackground from 'Survey/common/Components/StarsBackground';
import UploadedRecordInfoMessage from 'Survey/common/Components/UploadedRecordInfoMessage';
import BeetleGuide from '../common/BeetleGuide';
import {
  noBeetlesCaughtBlock,
  trapCommentAttr,
  trapDaysAttr,
  trapDisturbanceAttr,
  trapMarginAttr,
  trapWeatherAttr,
} from '../config';

type Props = {
  subSample: Sample;
  onAddNewSpecies: () => void;
  isDisabled: boolean;
};

const TrapMain = ({ subSample, onAddNewSpecies, isDisabled }: Props) => {
  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const [showGuide, setShowGuide] = useState(false);
  const mainProps = useHeaderScroll();

  const hasSpecies = !!subSample.occurrences.length;
  const prettyGridRef = <GridRefValue sample={subSample} />;

  const recordAttrs = { isDisabled, record: subSample.data };

  const navigateToOccurrence = (model: Sample | Occurrence) => {
    if (isDisabled) return;
    navigate(`${url}/occurrence/${model.cid}`);
  };

  return (
    <>
      <Main {...mainProps} className="pb-ion-25">
        <StarsBackground>
          {isDisabled && <UploadedRecordInfoMessage />}
        </StarsBackground>

        <div className="list">
          <div className="card top p-0! overflow-hidden flex flex-col gap-1 bg-transparent!">
            <Button
              href="https://www.rothamsted.ac.uk/sites/default/files/How%20to%20pitfall%20trap%20on%20your%20farm.pdf"
              prefix={<IonIcon icon={bookOutline} size="small" />}
              suffix={<IonIcon icon={openOutline} size="small" />}
              className="text-left bg-white!"
            >
              Click here for the guidance documents.
            </Button>

            <Button
              prefix={<IonIcon icon={beetleIcon} className="size-6" />}
              className="text-left bg-white!"
              onPress={() => setShowGuide(true)}
            >
              Carabid identification guide
            </Button>
          </div>

          <div className="rounded-list overflow-hidden">
            <div className="list-divider justify-start">
              <span className="mr-2">1.</span> Photo
            </div>
            <PhotoPicker model={subSample} />
          </div>

          <div className="rounded-list">
            <div className="list-divider justify-start">
              <span className="mr-2">2.</span> Details
            </div>
            <MenuAttrItem
              routerLink={`${url}/map`}
              value={prettyGridRef}
              icon={locationOutline}
              label="Trap Location"
              skipValueTranslation
              disabled={isDisabled}
              lines="full"
            />
            <Block block={trapMarginAttr} {...recordAttrs} />
            <MenuDateAttr
              label="Date put out"
              value={subSample.data.date}
              isDisabled={isDisabled}
              onChange={value => {
                subSample.data.date = value;
                subSample.save();
              }}
            />
            <InfoMessage inline>
              How many days the trap was left out before you emptied it.
            </InfoMessage>
            <Block
              block={trapDaysAttr}
              {...recordAttrs}
              onChange={(value: number | null) => {
                subSample.data[trapDaysAttr.id] = value;
                subSample.save();
              }}
            />
            <Block
              block={trapDisturbanceAttr}
              record={subSample.metadata}
              isDisabled={isDisabled}
              onChange={(
                value: ChoiceValues<typeof trapDisturbanceAttr.choices>
              ) => {
                subSample.metadata.trapDisturbance = value;
                subSample.save();
              }}
            />
            <Block
              block={trapWeatherAttr}
              record={subSample.metadata}
              isDisabled={isDisabled}
              onChange={(
                value: ChoiceValues<typeof trapWeatherAttr.choices>
              ) => {
                subSample.metadata.trapWeather = value;
                subSample.save();
              }}
            />
            {!hasSpecies &&
              (!isDisabled || subSample.metadata.nothingCaught) && (
                <Block
                  block={noBeetlesCaughtBlock}
                  record={subSample.metadata}
                  isDisabled={isDisabled}
                  onChange={(checked: boolean) => {
                    subSample.metadata.nothingCaught = checked;
                    subSample.save();
                  }}
                />
              )}
            <Block block={trapCommentAttr} {...recordAttrs} />
          </div>
        </div>

        {!isDisabled && !subSample.metadata.nothingCaught && (
          <Button
            color="secondary"
            prefix={<IonIcon src={cameraOutline} className="size-5" />}
            onPress={onAddNewSpecies}
            className="bg-secondary-600 mx-auto mt-10"
          >
            Add Species
          </Button>
        )}

        {!isDisabled && (
          <InfoBackgroundMessage name="showBeetlePhotoTip">
            Take one photo per beetle. Each one is kept as its own record with
            its own size; they're only combined by species in the report.
          </InfoBackgroundMessage>
        )}

        {!hasSpecies && !subSample.metadata.nothingCaught && (
          <InfoBackgroundMessage>
            Your species list is empty. <br /> Tap Add Species to take a photo
            of your first beetle.
          </InfoBackgroundMessage>
        )}

        <SpeciesList
          occurrences={subSample.occurrences}
          isDisabled={isDisabled}
          disableAI
          onOccurrenceClick={navigateToOccurrence}
          label={
            <div>
              <span className="mr-2">3.</span> Species
            </div>
          }
          useNumberedList
        />
      </Main>

      <BeetleGuide isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
};

export default observer(TrapMain);
