import { useContext, useMemo } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import { Page, Header, useAlert, TailwindContext, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import Sample from 'models/sample';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import RepeatSurveyCard, {
  canChooseRepeatVisit,
  copyVisitLocations,
  getLastVisit,
} from 'Survey/common/Components/RepeatSurveyCard';
import { beetleSiteSchema } from '../config';
import Main from './Main';

const Controller = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const match = useRouteMatch();
  const { navigate } = useContext(NavContext);

  const alert = useAlert();

  const { isDisabled } = sample;
  const isInvalid = !beetleSiteSchema.safeParse(sample.data).success;

  const lastVisit = getLastVisit(sample);

  const onNewVisit = () => {
    if (!canChooseRepeatVisit(sample)) return;

    sample.metadata.repeatVisitChosen = true;
    sample.save();
  };

  const onRepeatVisit = () => {
    if (!lastVisit || !canChooseRepeatVisit(sample)) return;

    copyVisitLocations(sample, lastVisit);
    sample.metadata.repeatVisitChosen = true;
    sample.save();
  };

  const repeatVisit = lastVisit && (
    <RepeatSurveyCard
      lastVisit={lastVisit}
      onNew={onNewVisit}
      onRepeat={onRepeatVisit}
    />
  );

  const onDone = () => {
    if (isInvalid) {
      alert({
        header: 'Missing',
        message: 'Please select a site before continuing.',
        buttons: [{ text: 'Got it', role: 'cancel' }],
      });

      return;
    }

    sample.metadata.completedDetails = true;
    sample.save();

    navigate(`${match.url}/traps`);
  };

  const doneButton = !repeatVisit && (
    <HeaderButton onClick={onDone} isInvalid={isInvalid}>
      Next
    </HeaderButton>
  );

  const origContext = useContext(TailwindContext);
  const tailwindContext = useMemo(
    () => ({ ...origContext, isDisabled }),
    [origContext, isDisabled]
  );

  return (
    <Page id="beetle-details" className="theme-ecosystem">
      <Header title="Survey details" rightSlot={doneButton} />
      <TailwindContext.Provider value={tailwindContext}>
        <Main sample={sample} repeatVisit={repeatVisit} />
      </TailwindContext.Provider>
    </Page>
  );
};

export default observer(Controller);
