import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import { Page, Header, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import type Sample from 'models/sample';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import RepeatSurveyCard, {
  canChooseRepeatVisit,
  copyVisitLocations,
  getLastVisit,
} from 'Survey/common/Components/RepeatSurveyCard';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
import useFinishSurveyWithReport from 'Survey/common/useFinishSurveyWithReport';
import Main from './Main';

const Controller = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const { isScrolled } = useHeaderScroll();
  const onFinish = useFinishSurveyWithReport(sample, `${url}/report`);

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

  const onAddTrap = async () => {
    const trap = sample.getSurvey().smp!.create!({});
    sample.samples.push(trap);
    await sample.save();

    navigate(`${url}/trap/${trap.cid}`);
  };

  const onTrapDelete = async (trap: Sample) => {
    if (sample.isDisabled) return;

    await trap.destroy();
  };

  const finishButton = !sample.isSynchronising && (
    <HeaderButton
      onClick={onFinish}
      isInvalid={!sample.isUploaded && !!sample.validateRemote()}
    >
      {sample.isUploaded ? 'Report' : 'Finish'}
    </HeaderButton>
  );

  return (
    <Page id="beetle-details" className="theme-ecosystem">
      <Header
        title="Ground beetles"
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
        rightSlot={finishButton}
        subheader={!!sample.data.training && <TrainingModeBanner />}
      />
      <Main
        sample={sample}
        repeatVisit={repeatVisit}
        onAddTrap={onAddTrap}
        onTrapDelete={onTrapDelete}
      />
    </Page>
  );
};

export default observer(Controller);
