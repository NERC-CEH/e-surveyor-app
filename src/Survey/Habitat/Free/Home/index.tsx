import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router-dom';
import {
  Page,
  Header,
  device,
  useAlert,
  ModelValidationMessage,
  captureImage,
  useSample,
} from '@flumens';
import { NavContext } from '@ionic/react';
import appModel from 'models/app';
import Media from 'models/image';
import Sample from 'models/sample';
import useHeaderScroll from 'helpers/useHeaderScroll';
import { usePromptImageSource } from 'Components/PhotoPickers/PhotoPicker';
import HeaderButton from 'Survey/common/Components/HeaderButton';
import TrainingModeBanner from 'Survey/common/Components/TrainingModeBanner';
import Main from './Main';

type URL = string;

const showFirstSurveyTip = (alert: ReturnType<typeof useAlert>) => {
  alert({
    skipTranslation: true,
    header: 'Your first survey',
    message: (
      <>
        You can add plant photos using your camera and we will try to identify
        them for you. Alternatively, you can long-press the button to enter the
        species manually.
      </>
    ),
    buttons: [
      {
        text: 'OK, got it',
        role: 'cancel',
        cssClass: 'primary',
      },
    ],
  });

  appModel.data.showFirstSurveyTip = false;
};

const showFirstPhotoTip = (alert: ReturnType<typeof useAlert>) => {
  if (!appModel.data.showFirstPhotoTip) return null;

  appModel.data.showFirstPhotoTip = false;

  return new Promise(resolve => {
    alert({
      skipTranslation: true,
      header: '5 tips for an AI-friendly image',
      message: (
        <ol>
          <li>
            Make sure that one part of your species (such as a flower or a leaf)
            is in the centre of the image.
          </li>
          <li>
            Try to avoid a busy background, particularly one with a lot of other
            species in it.
          </li>
          <li>
            Focus the image by tapping on the part of your species you want to
            take a photo of, and then slowly zoom in, refocusing as you go.
          </li>
          <li>
            Check that nothing is between the species and the camera, such as an
            insect or your finger.
          </li>
          <li>
            If the AI uis uncertain about hte species you can add more photos
            from different angles or of different parts of your species to help
            improve identification.
          </li>
        </ol>
      ),
      buttons: [
        {
          text: 'OK, got it',
          role: 'cancel',
          handler: resolve,
        },
      ],
    });
  });
};

const HomeController = () => {
  const match = useRouteMatch();
  const { navigate } = useContext(NavContext);
  const alert = useAlert();
  const promptImageSource = usePromptImageSource();
  const { isScrolled } = useHeaderScroll();

  const navToReport = async () => {
    navigate(`${match.url}/report`);
  };

  const { sample } = useSample<Sample>();
  if (!sample) throw new Error('Sample is missing');

  const attachImages = async (photoURLs: URL[]) => {
    // eslint-disable-next-line no-restricted-syntax
    for (const photoURL of photoURLs) {
      // eslint-disable-next-line no-await-in-loop
      const mediaModel = await Media.getImageModel(photoURL);

      const survey = sample.getSurvey();
      const newOccurrence = survey.occ!.create!({ photo: mediaModel });

      sample.occurrences.push(newOccurrence);

      device.isOnline && newOccurrence.identify(); // must be after adding to top sample to be able to access its location

      sample.save();
    }
  };

  const photoSelect = async () => {
    const shouldUseCamera = await promptImageSource();
    const cancelled = shouldUseCamera === null;
    if (cancelled) return;

    if (shouldUseCamera) {
      await showFirstPhotoTip(alert);
    }

    const photoURLs = await captureImage(
      shouldUseCamera ? { camera: true } : { multiple: true }
    );

    if (!photoURLs?.length) return;

    attachImages(photoURLs);
  };

  const onFinish = async () => {
    const invalids = sample.validateRemote();
    if (invalids) {
      const hasUnidentified = (value: unknown): boolean => {
        if (!value || typeof value !== 'object') return false;

        const validation = value as {
          attributes?: { errors?: unknown };
          models?: Record<string, unknown>;
        };
        if (
          Array.isArray(validation.attributes?.errors) &&
          validation.attributes.errors.includes('Plant has not been identified')
        )
          return true;

        return Object.values(validation.models || {}).some(hasUnidentified);
      };

      if (hasUnidentified(invalids)) {
        alert({
          header: "Some of photos you have taken haven't been identified",
          message:
            'You can identify them yourself by tapping the species photo and searching for the known species, or wait until you have phone signal, when the AI will identify them for you.',
          buttons: [
            {
              text: 'Got it',
              role: 'cancel',
            },
          ],
        });
        return;
      }

      alert({
        header: 'Survey incomplete',
        message: <ModelValidationMessage {...invalids} />,
        buttons: [{ text: 'Got it', role: 'cancel' }],
      });
      return;
    }
    sample.metadata.saved = true;
    await sample.save();

    appModel.data['draftId:habitat-free'] = '';
    navToReport();
  };

  const isInvalid = sample.validateRemote();

  const finishButton = sample.isSynchronising ? null : (
    <HeaderButton
      onClick={sample.metadata.saved ? navToReport : onFinish}
      isInvalid={!!isInvalid}
    >
      {sample.metadata.saved ? 'Report' : 'Finish'}
    </HeaderButton>
  );

  if (appModel.data.showFirstSurveyTip) showFirstSurveyTip(alert);

  const isTraining = !!sample.data.training;

  return (
    <Page id="survey-default-edit" className="theme-habitat">
      <Header
        title="Survey"
        rightSlot={finishButton}
        defaultHref="/home/surveys"
        subheader={isTraining && <TrainingModeBanner />}
        className={`stars-background-header ${isScrolled ? 'header-scrolled' : ''}`}
      />
      <Main sample={sample} photoSelect={photoSelect} />
    </Page>
  );
};

export default observer(HomeController);
