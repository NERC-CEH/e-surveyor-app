import { useContext } from 'react';
import { Page, Header, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import Sample from 'common/models/sample';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import Main from './Main';
import useNewnessCheck from './useNewnessCheck';

const Report = () => {
  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const { navigate } = useContext(NavContext);
  const { newnessMap } = useNewnessCheck(sample);

  const finishButton = (
    <HeaderButton onClick={() => navigate('/home/surveys', 'root')}>
      Done
    </HeaderButton>
  );

  return (
    <Page id="survey-moth-report" className="theme-ecosystem">
      <Header title="Report" rightSlot={finishButton} />
      <Main sample={sample} newnessMap={newnessMap} />
    </Page>
  );
};

export default Report;
