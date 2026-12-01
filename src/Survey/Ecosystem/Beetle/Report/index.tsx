import { useContext, useState } from 'react';
import { observer } from 'mobx-react';
import { Badge, Header, InfoMessage, Main, Page, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import type Sample from 'models/sample';
import FullScreenPhotoViewer from 'Components/FullScreenPhotoViewer';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import SpeciesCard from './SpeciesCard';
import summarise from './summarise';

const Report = () => {
  const { sample } = useSample<Sample>();
  const { navigate } = useContext(NavContext);
  const [activePhoto, setActivePhoto] = useState<string>();

  if (!sample) throw new Error('Sample is missing');

  const {
    individuals,
    unidentified,
    excluded,
    emptyTraps,
    disturbedTraps,
    species,
  } = summarise(sample.samples);

  const totals = [
    { label: 'Number of individuals', count: individuals },
    { label: 'Number of species', count: species.length },
    { label: 'Unidentified beetles', count: unidentified },
    { label: 'Number of traps', count: sample.samples.length },
    { label: 'Traps with no beetles', count: emptyTraps },
  ];

  const doneButton = (
    <HeaderButton onClick={() => navigate('/home/surveys', 'root')}>
      Done
    </HeaderButton>
  );

  return (
    <Page id="survey-beetle-report" className="theme-ecosystem">
      <Header title="Report" rightSlot={doneButton} />
      <Main>
        <div className="list py-5">
          {sample.isUploaded && (
            <InfoMessage color="success">Uploaded.</InfoMessage>
          )}

          <dl className="rounded-list divide-y divide-divider">
            {totals.map(({ label, count }) => (
              <div
                key={label}
                className="flex items-center justify-between px-4 py-2"
              >
                <dt>{label}</dt>
                <dd>
                  <Badge className="text-lg">{String(count)}</Badge>
                </dd>
              </div>
            ))}
          </dl>

          {!!excluded && (
            <InfoMessage>
              Records marked “This is not a beetle” were left out ({excluded}).
            </InfoMessage>
          )}
          {!!disturbedTraps.length && (
            <InfoMessage color="warning">
              Disturbed traps: {disturbedTraps.join(', ')}. Their beetles are
              included in the totals.
            </InfoMessage>
          )}

          <h3 className="list-divider">Your species:</h3>
          {!species.length && <p>No identified species to show.</p>}
          {species.map(entry => (
            <SpeciesCard
              key={entry.taxon.warehouseId}
              species={entry}
              onViewPhoto={setActivePhoto}
            />
          ))}
        </div>
        {activePhoto && (
          <FullScreenPhotoViewer
            photos={[activePhoto]}
            showGallery={0}
            onClose={() => setActivePhoto(undefined)}
          />
        )}
      </Main>
    </Page>
  );
};

export default observer(Report);
