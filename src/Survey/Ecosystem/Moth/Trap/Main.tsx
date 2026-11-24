import { useContext } from 'react';
import { observer } from 'mobx-react';
import { cameraOutline, locationOutline } from 'ionicons/icons';
import { useRouteMatch } from 'react-router';
import {
  Main,
  Button,
  MenuAttrItem,
  MenuAttrItemFromModel,
  InfoMessage,
} from '@flumens';
import { IonIcon, NavContext } from '@ionic/react';
import PhotoPicker from 'common/Components/PhotoPickers/PhotoPicker';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import InfoBackgroundMessage from 'Components/InfoBackgroundMessage';
import GridRefValue from 'Survey/common/Components/GridRefValue';
import MenuDateAttr from 'Survey/common/Components/MenuDateAttr';
import SpeciesList from 'Survey/common/Components/SpeciesList';
import StarsBackground from 'Survey/common/Components/StarsBackground';
import UploadedRecordInfoMessage from 'Survey/common/Components/UploadedRecordInfoMessage';

type Props = {
  sample: Sample;
  onAddSpecies: () => void;
};

const TrapMain = ({ sample, onAddSpecies }: Props) => {
  const { isDisabled } = sample;
  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const mainProps = useHeaderScroll();

  const hasSpecies = !!sample.occurrences.length;

  const navigateToOccurrence = (model: Sample | Occurrence) => {
    if (isDisabled || !(model instanceof Occurrence)) return;

    navigate(`${url}/occurrence/${model.cid}`);
  };

  return (
    <Main {...mainProps} className="pb-ion-25">
      <StarsBackground>
        {isDisabled && <UploadedRecordInfoMessage />}
      </StarsBackground>

      <div className="list">
        <div className="rounded-list card top p-0! overflow-hidden">
          <div className="list-divider justify-between p-2">
            <div>
              <span className="mr-2">1.</span> Photo
            </div>
          </div>
          <PhotoPicker model={sample} />
        </div>

        <div className="rounded-list">
          <div className="list-divider justify-between p-2">
            <div>
              <span className="mr-2">2.</span> Details
            </div>
          </div>

          <MenuAttrItem
            routerLink={`${url}/location`}
            icon={locationOutline}
            label="Location"
            value={<GridRefValue sample={sample} />}
            skipValueTranslation
            disabled={isDisabled}
            lines="full"
          />
          <InfoMessage inline>
            Record where this trap is, so it can be placed in the same spot on
            your next visit.
          </InfoMessage>
          <MenuDateAttr
            label="Date"
            isDisabled={isDisabled}
            value={sample.data.date}
            onChange={value => {
              sample.data.date = value;
            }}
          />
          {!sample.data.date && (
            <InfoMessage inline>
              If trapping overnight please enter the date for the evening on
              which the trap was put out.
            </InfoMessage>
          )}
          <MenuAttrItemFromModel
            model={sample}
            attr="comment"
            skipValueTranslation
            disabled={isDisabled}
            lines="none"
          />
        </div>
      </div>

      {!isDisabled && (
        <Button
          color="secondary"
          prefix={<IonIcon src={cameraOutline} className="size-5" />}
          onPress={onAddSpecies}
          onLongPress={() => navigate(`${url}/taxon`)}
          className="bg-secondary-600 mx-auto mt-10 mb-5"
        >
          Add species
        </Button>
      )}

      {!hasSpecies && (
        <InfoBackgroundMessage>
          Your species list is empty. <br /> Tap Add species to take a photo of
          a moth for the AI to identify, or long press to search for a species.
        </InfoBackgroundMessage>
      )}

      <SpeciesList
        label={
          <div>
            <span className="mr-2">3.</span> Species
          </div>
        }
        occurrences={sample.occurrences}
        isDisabled={isDisabled}
        useDoughnut
        showPhoto
        showGallery={false}
        allowReidentify
        onOccurrenceClick={navigateToOccurrence}
        useNumberedList
      />

      {!isDisabled && hasSpecies && (
        <>
          <InfoBackgroundMessage name="showMothSpeciesListTip">
            Swipe left on a species to delete it. Tap the number to increase the
            count, and tap the species name to edit.
          </InfoBackgroundMessage>
          <InfoBackgroundMessage name="showWiFiSettingTip">
            To avoid uploading photos while using mobile data, you can disable
            this feature in the app settings.
          </InfoBackgroundMessage>
        </>
      )}
    </Main>
  );
};

export default observer(TrapMain);
