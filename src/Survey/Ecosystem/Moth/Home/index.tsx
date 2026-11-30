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
import appModel from 'models/app';
import Sample, { useValidateCheck } from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import RepeatSurveyCard, {
  canChooseRepeatVisit,
  copyVisitLocations,
  getLastVisit,
} from 'Survey/common/Components/RepeatSurveyCard';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
import useUploadSurveyConfirmation from 'Survey/common/useUploadSurveyConfirmation';
import config from '../config';
import Main from './Main';

const HomeController = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const { isScrolled } = useHeaderScroll();
  const toast = useToast();
  const checkSampleStatus = useValidateCheck(sample);
  const checkUserStatus = useUserStatusCheck();
  const showUploadSurveyConfirmation = useUploadSurveyConfirmation();

  const onFinish = async () => {
    if (sample.isSynchronising) return;

    if (sample.isUploaded) {
      navigate(`${url}/report`);
      return;
    }

    if (!checkSampleStatus()) return;

    try {
      const isUserOK = await checkUserStatus();
      if (!isUserOK) return;

      const isConfirmed = await showUploadSurveyConfirmation();
      if (!isConfirmed) return;

      sample.cleanUp();

      if (!sample.metadata.saved) {
        sample.data.surveyEndTime = toISOTimezoneString(new Date());
      }

      sample.metadata.saved = true;
      await sample.save();

      const isUploaded = await sample.syncRemote(toast.error);
      if (!isUploaded) return;

      appModel.data[`draftId:${config.name}`] = '';
      navigate(`${url}/report`);
    } catch (error) {
      toast.error(error);
    }
  };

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
    <HeaderButton onClick={onFinish} isInvalid={!!sample.validateRemote()}>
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
