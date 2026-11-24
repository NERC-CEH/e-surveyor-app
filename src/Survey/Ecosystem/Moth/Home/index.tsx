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
import HeaderButton from 'Survey/common/Components/HeaderButton';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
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

  const onFinish = async () => {
    if (!checkSampleStatus()) return;

    try {
      sample.cleanUp();

      if (!sample.metadata.saved) {
        sample.data.surveyEndTime = toISOTimezoneString(new Date());
      }

      sample.metadata.saved = true;
      await sample.save();
      appModel.data[`draftId:${config.name}`] = '';
      navigate(`${url}/report`);
    } catch (error) {
      toast.error(error);
    }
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
      {sample.metadata.saved ? 'Report' : 'Finish'}
    </HeaderButton>
  );

  return (
    <Page id="survey-moth-home" className="theme-ecosystem">
      <Header
        title="Moth recording"
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
        rightSlot={finishButton}
        subheader={!!sample.data.training && <TrainingModeBanner />}
      />
      <Main sample={sample} onAddTrap={onAddTrap} onTrapDelete={onTrapDelete} />
    </Page>
  );
};

export default observer(HomeController);
