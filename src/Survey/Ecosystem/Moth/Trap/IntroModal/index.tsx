import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react';
import {
  cameraOutline,
  chevronDownOutline,
  closeOutline,
} from 'ionicons/icons';
import {
  IonContent,
  IonIcon,
  IonModal,
  useIonViewDidEnter,
} from '@ionic/react';
import { Button } from 'common/flumens';
import type Sample from 'models/sample';
import deleteImage from './delete.png';
import moth1Image from './moth1.png';
import moth2Image from './moth2.png';

const INITIAL_BREAKPOINT = 0.85;
// Session-only: revisiting any trap in this survey must not repeat the tips.
const shownSurveys = new WeakSet<Sample>();

const RecordingTip = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <details className="group">
    <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-lg [&::-webkit-details-marker]:hidden">
      {title}
      <IonIcon
        icon={chevronDownOutline}
        aria-hidden="true"
        className="group-open:rotate-180"
      />
    </summary>
    {children}
  </details>
);

type Props = { sample: Sample };

const IntroModal = ({ sample }: Props) => {
  const [isOpen, setIsOpen] = useState(false);

  useIonViewDidEnter(() => {
    if (sample.isDisabled || shownSurveys.has(sample)) return;

    shownSurveys.add(sample);
    setIsOpen(true);
  }, [sample]);

  return (
    <IonModal
      isOpen={isOpen}
      breakpoints={[0, INITIAL_BREAKPOINT, 1]}
      initialBreakpoint={INITIAL_BREAKPOINT}
      expandToScroll={false}
      onDidDismiss={() => setIsOpen(false)}
      aria-label="Recording tips"
      className="theme-ecosystem [--background:var(--ion-page-background)] [--backdrop-opacity:0.7]!"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <h2 className="m-0 text-xl font-semibold">Recording tips</h2>
        <Button
          fill="clear"
          shape="round"
          aria-label="Close recording tips"
          onPress={() => setIsOpen(false)}
          className="h-11 w-11 p-0"
        >
          <IonIcon icon={closeOutline} className="size-6" aria-hidden="true" />
        </Button>
      </div>
      <IonContent>
        <div className="px-5 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <h3 className="m-0 mb-5 text-lg font-normal">Photographing moths</h3>
          <div className="mb-5 grid grid-cols-2 gap-4">
            <div>
              <img
                src={moth1Image}
                alt="A larger moth photographed from above"
                className="mb-2 h-28 w-full rounded-xl object-cover"
              />
              <p className="m-0">Larger, flatter moths: from above</p>
            </div>
            <div>
              <img
                src={moth2Image}
                alt="A small moth photographed from the side"
                className="mb-2 h-28 w-full rounded-xl object-cover"
              />
              <p className="m-0">Small moths: from the side</p>
            </div>
          </div>

          <div className="divide-y divide-neutral-300 border-y border-neutral-300">
            <RecordingTip title="Adding a photo">
              <div className="pb-4">
                Tap to take a photo. Long press to search for a species.
                <Button
                  color="secondary"
                  prefix={<IonIcon src={cameraOutline} className="size-5" />}
                  className="bg-secondary-600 mx-auto mt-10 mb-5"
                >
                  Add species
                </Button>
              </div>
            </RecordingTip>
            <RecordingTip title="Counting moths">
              <div className="space-y-3 pb-4">
                <p className="m-0">
                  <b>Not sure if they’re the same species?</b> Take 1 photo of
                  each moth individually. Each photo is counted as 1 moth.
                </p>
                <p className="m-0">
                  <b>Sure they’re the same species?</b> Take 1 photo, then tap
                  the number to add a count.
                </p>
              </div>
            </RecordingTip>
            <RecordingTip title="Deleting a record">
              <div className="pb-4">
                Swipe left to delete the record.
                <img
                  src={deleteImage}
                  alt="Swipe a record left to reveal Delete"
                  className="mx-auto"
                />
              </div>
            </RecordingTip>
          </div>
        </div>
      </IonContent>
    </IonModal>
  );
};

export default observer(IntroModal);
