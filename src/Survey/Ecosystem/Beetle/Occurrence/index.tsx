import { useContext } from 'react';
import { observer } from 'mobx-react';
import {
  Page,
  Header,
  device,
  useAlert,
  useLoader,
  useSample,
  useToast,
} from '@flumens';
import { NavContext } from '@ionic/react';
import appModel from 'models/app';
import type Occurrence from 'models/occurrence';
import type Sample from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import Main from './Main';

const OccurrenceController = () => {
  const { occurrence } = useSample<Sample, Occurrence>();
  const { goBack } = useContext(NavContext);
  const alert = useAlert();
  const toast = useToast();
  const loader = useLoader();
  const checkUserStatus = useUserStatusCheck();

  const onReidentify = async () => {
    if (
      !occurrence ||
      occurrence.isDisabled ||
      !occurrence.media.length ||
      occurrence.isIdentifying ||
      !device.isOnline ||
      (appModel.data.useWiFiDataConnection && device.connectionType !== 'wifi')
    )
      return;

    if (!(await checkUserStatus())) return;

    loader.show('Please wait...');
    try {
      await occurrence.identify('beetle');
    } catch (error) {
      toast.error(error);
    }
    loader.hide();
  };

  const showDeleteConfirmation = () => {
    if (!occurrence || occurrence.isDisabled) return;

    alert({
      header: 'Delete beetle record?',
      message: 'This will delete the record and its photos from this trap.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          role: 'destructive',
          handler: async () => {
            try {
              await occurrence.destroy();
              goBack();
            } catch (error) {
              toast.error(error);
            }
          },
        },
      ],
    });
  };

  return (
    <Page id="beetle-occurrence" className="theme-ecosystem">
      <Header title="Beetle" />
      {occurrence && (
        <Main
          occurrence={occurrence}
          isDisabled={occurrence.isDisabled}
          onDelete={showDeleteConfirmation}
          onReidentify={onReidentify}
        />
      )}
    </Page>
  );
};

export default observer(OccurrenceController);
