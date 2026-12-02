import { useContext } from 'react';
import { observer } from 'mobx-react';
import { Redirect } from 'react-router-dom';
import { Page, Header, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import type Sample from 'models/sample';
import Main from 'Components/ReportView';
import HeaderButton from 'Survey/common/Components/HeaderButton';

const ReportController = () => {
  const { sample } = useSample<Sample>();
  const { navigate } = useContext(NavContext);
  if (!sample) throw new Error('Sample is missing');

  if (!sample.isUploaded) return <Redirect to="/home/surveys" />;

  // Free Sampling records directly on the survey; quadrats and older Free records use sub-samples.
  const occurrences = [
    ...sample.occurrences,
    ...sample.samples.flatMap(quadrat => quadrat.occurrences),
  ];

  const doneButton = (
    <HeaderButton onClick={() => navigate('/home/surveys', 'root')}>
      Done
    </HeaderButton>
  );

  return (
    <Page id="survey-report" className="theme-habitat">
      <Header
        title="Report"
        rightSlot={doneButton}
        defaultHref="/home/surveys"
      />
      <Main
        occurrences={occurrences}
        showHabitats={sample.data.seeded !== 'Yes'}
      />
    </Page>
  );
};

export default observer(ReportController);
