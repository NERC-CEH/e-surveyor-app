import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import { Page, Header, useAlert, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import Sample from 'models/sample';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import RepeatSurveyCard, {
  canChooseRepeatVisit,
  copyVisitLocations,
  getLastVisit,
} from 'Survey/common/Components/RepeatSurveyCard';
import surveyConfig, {
  getDetailsValidationSchema,
  PLACEMENT_EXISTING_VALUE,
  quadratLengthAttr,
  quadratPlacementAttr,
  quadratWidthAttr,
  surveyProtocolAttr,
  transectLengthAttr,
} from '../config';
import Main from './Main';

const validate = (data: unknown) =>
  getDetailsValidationSchema().safeParse(data).error;

const Controller = () => {
  const match = useRouteMatch();
  const alert = useAlert();
  const { navigate } = useContext(NavContext);
  const { isScrolled } = useHeaderScroll();

  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const lastVisit = getLastVisit(sample);

  const onNewVisit = () => {
    if (!canChooseRepeatVisit(sample)) return;

    sample.metadata.repeatVisitChosen = true;
    sample.save();
  };

  const onRepeatVisit = () => {
    if (!lastVisit || !canChooseRepeatVisit(sample)) return;

    copyVisitLocations(sample, lastVisit);
    sample.data.quadrats = sample.samples.length;

    const setupFields = [
      surveyProtocolAttr.id,
      quadratWidthAttr.id,
      quadratLengthAttr.id,
      transectLengthAttr.id,
    ];
    setupFields.forEach(key => {
      sample.data[key] = lastVisit.data[key] ?? sample.data[key];
    });

    sample.data[quadratPlacementAttr.id] = PLACEMENT_EXISTING_VALUE;

    sample.metadata.repeatVisitChosen = true;
    sample.metadata.completedDetails = true; // lock the protocol and other fields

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
    const invalids = validate(sample.data);
    if (invalids) {
      alert({
        header: 'Missing',
        skipTranslation: true,
        message: (
          <>
            {invalids.issues.map(issue => (
              <div key={issue.path.join('.')}>{issue.message}</div>
            ))}
          </>
        ),
        buttons: [{ text: 'Got it', role: 'cancel' }],
      });
      return;
    }

    if (!sample.metadata.completedDetails && !sample.samples.length) {
      // Repeated quadrats are already created when accepting the previous visit.
      for (let i = 0; i < (sample.data.quadrats || 0); i++) {
        const quadratSample = surveyConfig.smp.create();
        sample.samples.push(quadratSample);
      }
    }

    sample.metadata.completedDetails = true;
    sample.save();

    navigate(`${match.url}/quadrats`);
  };

  const isInvalid = !!validate(sample.data);
  const doneButton = !repeatVisit && (
    <HeaderButton onClick={onDone} isInvalid={isInvalid}>
      Next
    </HeaderButton>
  );

  return (
    <Page id="transect-home" className="theme-habitat">
      <Header
        backButtonLabel="Home"
        title="Survey setup"
        rightSlot={doneButton}
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
      />
      <Main
        sample={sample}
        isDisabled={sample.isUploaded}
        repeatVisit={repeatVisit}
      />
    </Page>
  );
};

export default observer(Controller);
