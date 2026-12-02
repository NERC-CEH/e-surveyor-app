import { observer } from 'mobx-react';
import { Header, Page, useSample } from '@flumens';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import type Sample from 'models/sample';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
import useFinishSurveyWithReport from 'Survey/common/useFinishSurveyWithReport';
import Main from './Main';

const Controller = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const { isScrolled } = useHeaderScroll();
  const reportURL = `${sample.getSurvey().baseURL}/${sample.cid}/report`;
  const onFinish = useFinishSurveyWithReport(sample, reportURL);

  const finishButton = sample.isSynchronising ? null : (
    <HeaderButton
      onClick={onFinish}
      isInvalid={!sample.isUploaded && !!sample.validateRemote()}
    >
      {sample.isUploaded ? 'Report' : 'Finish'}
    </HeaderButton>
  );

  const isTraining = !!sample.data.training;

  return (
    <Page id="transect-transects" className="theme-habitat">
      <Header
        title="Quadrats"
        rightSlot={finishButton}
        subheader={isTraining && <TrainingModeBanner />}
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
      />
      <Main sample={sample} />
    </Page>
  );
};

export default observer(Controller);
