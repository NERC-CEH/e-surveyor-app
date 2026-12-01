import { useContext } from 'react';
import { informationCircle, shieldCheckmarkOutline } from 'ionicons/icons';
import { useAlert, useToast } from '@flumens';
import { IonIcon, NavContext } from '@ionic/react';
import appModel from 'models/app';
import { useValidateCheck, type default as Sample } from 'models/sample';
import { useUserStatusCheck } from 'models/user';

const uploadMessage = (
  <div className="space-y-4 text-left">
    <p>Your report will appear after it has uploaded. You’ll need a signal.</p>
    <p className="flex items-start gap-2 rounded-lg bg-neutral-100 p-3">
      <IonIcon icon={shieldCheckmarkOutline} className="mt-0.5 shrink-0" />
      <span>
        <b>Shared with:</b> e-Surveyor (UKCEH).
      </span>
    </p>
    <p className="flex items-start gap-2">
      <IonIcon icon={informationCircle} className="mt-0.5 shrink-0" />
      <span>
        No signal? Tap <b>Not yet</b>. Your survey stays saved on your phone,
        and you can upload it from My Surveys later. Your report will appear
        after upload.
      </span>
    </p>
  </div>
);

const confirmReportUpload = (alert: ReturnType<typeof useAlert>) =>
  new Promise<boolean>(resolve => {
    alert({
      header: 'Upload your survey?',
      message: uploadMessage,
      cssClass: [
        '[&_.alert-wrapper]:w-[calc(100%-2rem)]!',
        '[&_.alert-wrapper]:max-w-sm!',
        '[&_.alert-message]:max-h-none!',
        '[&_.alert-button-group]:grid!',
        '[&_.alert-button-group]:grid-cols-2',
        '[&_.alert-button-group]:gap-2',
        '[&_.alert-button-group]:px-4!',
        '[&_.alert-button-group]:pb-4!',
        '[&_.alert-button]:m-0!',
        '[&_.alert-button]:justify-center!',
        '[&_.alert-button]:rounded-lg!',
        '[&_.alert-button]:border!',
        '[&_.alert-button]:border-primary-700!',
        '[&_.alert-button]:font-semibold!',
        '[&_.alert-button:not(.alert-button-role-cancel)]:bg-primary-700!',
        '[&_.alert-button-role-cancel]:bg-white!',
        '[&_.alert-button-inner]:justify-center!',
        '[&_.alert-button:not(.alert-button-role-cancel)_.alert-button-inner]:text-white!',
        '[&_.alert-button-role-cancel_.alert-button-inner]:text-primary-900!',
      ],
      skipTranslation: true,
      backdropDismiss: false,
      buttons: [
        { text: 'Not yet', role: 'cancel', handler: () => resolve(false) },
        { text: 'Upload', handler: () => resolve(true) },
      ],
    });
  });

export default function useFinishSurveyWithReport(
  sample: Sample,
  reportURL: string,
  onFirstFinish?: () => void
) {
  const { navigate } = useContext(NavContext);
  const alert = useAlert();
  const toast = useToast();
  const validate = useValidateCheck(sample);
  const checkUserStatus = useUserStatusCheck();

  return async () => {
    if (sample.isSynchronising) return;

    if (sample.isUploaded) {
      navigate(reportURL);
      return;
    }

    if (!validate()) return;

    try {
      const shouldUpload = await confirmReportUpload(alert);

      sample.cleanUp();

      if (!sample.metadata.saved) onFirstFinish?.();

      sample.metadata.saved = true;
      await sample.save();
      const draftKey = `draftId:${sample.getSurvey().name}` as const;
      if (appModel.data[draftKey] === sample.cid) appModel.data[draftKey] = '';

      if (!shouldUpload) {
        navigate('/home/surveys?segment=pending', 'root');
        return;
      }

      if (!(await checkUserStatus())) return;

      const synced = await sample.syncRemote(toast.error);
      if (synced && sample.isUploaded) navigate(reportURL);
    } catch (error) {
      toast.error(error);
    }
  };
}
