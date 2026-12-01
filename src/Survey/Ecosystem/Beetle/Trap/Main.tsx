import { useState, useContext } from 'react';
import { observer } from 'mobx-react';
import {
  bookOutline,
  cameraOutline,
  locationOutline,
  openOutline,
} from 'ionicons/icons';
import { useRouteMatch } from 'react-router';
import { Block, Button, Main, MenuAttrItem } from '@flumens';
import { IonIcon, NavContext } from '@ionic/react';
import InfoBackgroundMessage from 'common/Components/InfoBackgroundMessage';
import beetleIcon from 'common/images/beetle.svg';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import SinglePhotoPicker from 'Components/PhotoPickers/SinglePhotoPicker';
import GridRefValue from 'Survey/common/Components/GridRefValue';
import MenuDateAttr from 'Survey/common/Components/MenuDateAttr';
import SpeciesList from 'Survey/common/Components/SpeciesList';
import BeetleGuide from '../common/BeetleGuide';
import {
  noBeetlesCaughtBlock,
  trapCommentAttr,
  trapDaysAttr,
  trapMarginAttr,
} from '../config';
import './styles.scss';

type Props = {
  subSample: Sample;
  onAddNewSpecies: () => void;
  isDisabled: boolean;
};

const TrapMain = ({ subSample, onAddNewSpecies, isDisabled }: Props) => {
  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const [showGuide, setShowGuide] = useState(false);

  const prettyGridRef = <GridRefValue sample={subSample} />;

  const recordAttrs = { isDisabled, record: subSample.data };

  const navigateToOccurrence = (model: Sample | Occurrence) => {
    if (isDisabled) return;
    navigate(`${url}/occurrence/${model.cid}`);
  };

  return (
    <>
      <Main>
        <div className="mt-2 flex flex-col pb-5">
          <div className="list m-2.5">
            <Button
              href="https://www.rothamsted.ac.uk/sites/default/files/How%20to%20pitfall%20trap%20on%20your%20farm.pdf"
              prefix={<IonIcon icon={bookOutline} size="small" />}
              suffix={<IonIcon icon={openOutline} size="small" />}
              className="text-left"
            >
              Click here for the guidance documents.
            </Button>

            <Button
              prefix={<IonIcon icon={beetleIcon} className="size-6" />}
              className="mt-1 w-full text-left"
              onPress={() => setShowGuide(true)}
            >
              Carabid identification guide
            </Button>

            <div className="rounded-list mt-3">
              <div className="list-divider">Details</div>
              <SinglePhotoPicker label="Trap photo" model={subSample} />
              <MenuAttrItem
                routerLink={`${url}/map`}
                value={prettyGridRef}
                icon={locationOutline}
                label="Trap Location"
                skipValueTranslation
                disabled={isDisabled}
                lines="full"
              />

              <MenuDateAttr
                label="Date put out"
                value={subSample.data.date}
                isDisabled={isDisabled}
                onChange={value => {
                  subSample.data.date = value;
                  subSample.save();
                }}
              />
              <Block
                block={trapDaysAttr}
                {...recordAttrs}
                onChange={(value: number | null) => {
                  subSample.data[trapDaysAttr.id] = value;
                  subSample.save();
                }}
              />
              <Block block={trapMarginAttr} {...recordAttrs} />
              {!subSample.occurrences.length &&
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
              onPress={onAddNewSpecies}
              color="secondary"
              prefix={<IonIcon icon={cameraOutline} className="size-6" />}
              className="mx-auto mt-10 bg-secondary-600"
            >
              Add species
            </Button>
          )}

          {!isDisabled && (
            <InfoBackgroundMessage name="showBeetlePhotoTip" className="mt-4">
              Take one photo per beetle. Each one is kept as its own record with
              its own size; they're only combined by species in the report.
            </InfoBackgroundMessage>
          )}

          {!subSample.occurrences.length &&
            !subSample.metadata.nothingCaught && (
              <InfoBackgroundMessage className="mt-4">
                Your species list is empty. <br /> Tap the orange species button
                to add your first beetle.
              </InfoBackgroundMessage>
            )}

          {!!subSample.occurrences.length && (
            <div className="flex flex-col gap-5">
              <SpeciesList
                occurrences={subSample.occurrences}
                isDisabled={isDisabled}
                disableAI
                onOccurrenceClick={navigateToOccurrence}
                useNumberedList
              />
            </div>
          )}
        </div>
      </Main>

      <BeetleGuide isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
};

export default observer(TrapMain);
