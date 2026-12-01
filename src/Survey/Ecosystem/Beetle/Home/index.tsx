import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import { Page, Header, useSample, useToast } from '@flumens';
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
import Main from './Main';

const Controller = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const { url } = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const { isScrolled } = useHeaderScroll();
  const toast = useToast();
  const checkUserStatus = useUserStatusCheck();
  const checkSampleStatus = useValidateCheck(sample);
  const showUploadSurveyConfirmation = useUploadSurveyConfirmation();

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

  const onFinish = async () => {
    if (!checkSampleStatus()) return;

    sample.metadata.saved = true;
    await sample.save();

    appModel.data['draftId:beetle'] = '';
    navigate('/home/surveys', 'root');
  };

  const onUpload = async () => {
    if (!(await checkUserStatus())) return;
    if (!checkSampleStatus()) return;
    if (!(await showUploadSurveyConfirmation())) return;
    if (!(await sample.syncRemote(toast.error))) return;

    navigate('/home/surveys', 'root');
  };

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

  const finishButton = !sample.isDisabled && !sample.isSynchronising && (
    <HeaderButton
      onClick={sample.metadata.saved ? onUpload : onFinish}
      isInvalid={!!sample.validateRemote()}
    >
      {sample.metadata.saved ? 'Upload' : 'Finish'}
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
