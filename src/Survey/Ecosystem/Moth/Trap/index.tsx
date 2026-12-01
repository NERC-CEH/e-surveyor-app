import { observer } from 'mobx-react';
import {
  Page,
  useToast,
  captureImage,
  device,
  Header,
  useSample,
} from '@flumens';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import appModel from 'models/app';
import Media from 'models/image';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
import IntroModal from './IntroModal';
import Main from './Main';

const TrapController = () => {
  const { sample: surveySample, subSample: sample } = useSample<Sample>();
  if (!surveySample) throw new Error('Sample is missing');
  if (!sample) throw new Error('Sub-sample is missing');

  const { isScrolled } = useHeaderScroll();
  const toast = useToast();
  const checkUserStatus = useUserStatusCheck();

  const surveyConfig = sample.getSurvey();

  const onIdentifyOccurrence = async (occ: Occurrence) => {
    if (appModel.data.useWiFiDataConnection && device.connectionType !== 'wifi')
      return;

    const isUserOK = await checkUserStatus();
    if (!isUserOK) return;

    try {
      await occ.identify();
    } catch (error) {
      toast.error(error);
    }
  };

  const onAddSpecies = async () => {
    const photoURLs = await captureImage({ camera: true });
    const images = await Promise.all(photoURLs.map(Media.getImageModel));

    images.forEach((photo: Media) => {
      const newOccurrence = surveyConfig.occ!.create!({ photo });
      sample.metadata.nothingCaught = false;
      sample.occurrences.push(newOccurrence);
      sample.save();

      if (device.isOnline) onIdentifyOccurrence(newOccurrence);
    });
  };

  const isTraining = !!surveySample.data.training;

  return (
    <Page id="survey-moth-trap" className="theme-ecosystem">
      <Header
        title={sample.getPrettyName()}
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
        subheader={isTraining && <TrainingModeBanner />}
      />
      <Main sample={sample} onAddSpecies={onAddSpecies} />
      <IntroModal sample={surveySample} />
    </Page>
  );
};

export default observer(TrapController);
