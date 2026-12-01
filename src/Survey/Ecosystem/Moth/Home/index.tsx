import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router';
import {
  Header,
  Page,
  toISOTimezoneString,
  useSample,
  useToast,
} from '@flumens';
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

const HomeController = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const { isScrolled } = useHeaderScroll();
  const toast = useToast();
  const onFinish = useFinishSurveyWithReport(sample, `${url}/report`, () => {
    sample.data.surveyEndTime = toISOTimezoneString(new Date());
  });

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

  const onAddTrap = async () => {
    if (sample.isDisabled) return;

    try {
      const trap = sample.getSurvey().smp!.create!({ surveySample: sample });
      sample.samples.push(trap);
      await sample.save();
      navigate(`${url}/trap/${trap.cid}`);
    } catch (error) {
      toast.error(error);
    }
  };

  const onTrapDelete = async (trap: Sample) => {
    if (sample.isDisabled) return;

    try {
      await trap.destroy();
      await sample.save();
    } catch (error) {
      toast.error(error);
    }
  };

  const finishButton = sample.isSynchronising ? null : (
    <HeaderButton
      onClick={onFinish}
      isInvalid={!sample.isUploaded && !!sample.validateRemote()}
    >
      {sample.isUploaded ? 'Report' : 'Finish'}
    </HeaderButton>
  );

  const repeatVisit = lastVisit && (
    <RepeatSurveyCard
      lastVisit={lastVisit}
      onNew={onNewVisit}
      onRepeat={onRepeatVisit}
    />
  );

  return (
    <Page id="survey-moth-home" className="theme-ecosystem">
      <Header
        title="Moth recording"
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
        rightSlot={finishButton}
        subheader={!!sample.data.training && <TrainingModeBanner />}
      />
      <Main
        sample={sample}
        onAddTrap={onAddTrap}
        onTrapDelete={onTrapDelete}
        repeatVisit={repeatVisit}
      />
    </Page>
  );
};

export default observer(HomeController);
