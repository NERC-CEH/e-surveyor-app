import { useState } from 'react';
import { observer } from 'mobx-react';
import {
  Page,
  useToast,
  captureImage,
  device,
  Header,
  useSample,
} from '@flumens';
import { useIonViewDidEnter } from '@ionic/react';
import useHeaderScroll from 'common/helpers/useHeaderScroll';
import appModel from 'models/app';
import Media from 'models/image';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
import TrapFinishButton from 'Survey/common/Components/TrapFinishButton';
import IntroModal from './IntroModal';
import Main from './Main';

const TrapController = () => {
  const { sample: surveySample, subSample: sample } = useSample<Sample>();
  if (!surveySample) throw new Error('Sample is missing');
  if (!sample) throw new Error('Sub-sample is missing');

  const { isScrolled } = useHeaderScroll();
  const toast = useToast();
  const checkUserStatus = useUserStatusCheck();
  const [isTipsOpen, setIsTipsOpen] = useState(false);

  useIonViewDidEnter(() => {
    if (surveySample.isDisabled || !appModel.data.showMothRecordingTips) return;

    appModel.data.showMothRecordingTips = false;
    appModel.save();
    setIsTipsOpen(true);
  }, [surveySample]);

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
        rightSlot={<TrapFinishButton trap={sample} />}
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
        subheader={isTraining && <TrainingModeBanner />}
      />
      <Main
        sample={sample}
        onAddSpecies={onAddSpecies}
        onShowTips={() => setIsTipsOpen(true)}
      />
      <IntroModal isOpen={isTipsOpen} onClose={() => setIsTipsOpen(false)} />
    </Page>
  );
};

export default observer(TrapController);
