import { useContext } from 'react';
import { observer } from 'mobx-react';
import { Header, Page, device, useLoader, useSample, useToast } from '@flumens';
import { NavContext } from '@ionic/react';
import appModel from 'models/app';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import Main from './Main';

const OccurrenceController = () => {
  const { occurrence } = useSample<Sample, Occurrence>();
  if (!occurrence) throw new Error('Occurrence is missing');

  const sample = occurrence.parent;
  const isDisabled = sample?.isUploaded || false;
  const { goBack } = useContext(NavContext);
  const toast = useToast();
  const loader = useLoader();
  const checkUserStatus = useUserStatusCheck();

  const onReidentify = async () => {
    if (
      isDisabled ||
      !occurrence.media.length ||
      occurrence.isIdentifying ||
      !device.isOnline ||
      (appModel.data.useWiFiDataConnection && device.connectionType !== 'wifi')
    )
      return;

    const isUserOK = await checkUserStatus();
    if (!isUserOK) return;

    try {
      loader.show('Please wait...');
      await occurrence.identify();
    } catch (error) {
      toast.error(error);
    }
    loader.hide();
  };

  const onPhotosChange = () => {
    if (occurrence.canReIdentify()) {
      onReidentify();
    }
  };

  const onDelete = async () => {
    sample?.occurrences.remove(occurrence);
    await occurrence.destroy();
    goBack();
  };

  return (
    <Page id="survey-moth-occurrence" className="theme-ecosystem">
      <Header title="Occurrence" />
      <Main
        occurrence={occurrence}
        isDisabled={isDisabled}
        onDelete={onDelete}
        onPhotosChange={onPhotosChange}
        onReidentify={onReidentify}
      />
    </Page>
  );
};

export default observer(OccurrenceController);
