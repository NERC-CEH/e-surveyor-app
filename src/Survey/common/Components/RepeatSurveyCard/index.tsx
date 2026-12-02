import { useState } from 'react';
import { observer } from 'mobx-react';
import { refreshOutline } from 'ionicons/icons';
import { Button, dateFormatGB } from '@flumens';
import { IonIcon } from '@ionic/react';
import samples, { byDate } from 'models/collections/samples';
import type Sample from 'models/sample';
import repeatedLocationsBlock from 'Survey/common/repeatedLocations';
import LastVisitModal from './LastVisitModal';

export function canChooseRepeatVisit(sample: Sample) {
  return (
    !!sample.data.locationId &&
    !sample.isDisabled &&
    !sample.metadata.saved &&
    !sample.metadata.repeatVisitChosen &&
    !sample.samples.length
  );
}

export function getLastVisit(sample: Sample) {
  if (!canChooseRepeatVisit(sample)) return undefined;

  const isPreviousVisit = (visit: Sample) =>
    visit.cid !== sample.cid &&
    visit.data.surveyId === sample.data.surveyId &&
    !!visit.data.training === !!sample.data.training &&
    !!visit.id &&
    visit.samples.length > 0 &&
    visit.data.locationId === sample.data.locationId;

  return samples
    .filter(isPreviousVisit)
    .sort((a, b) => byDate(a, b) || b.createdAt - a.createdAt)[0];
}

export function copyVisitLocations(sample: Sample, lastVisit: Sample) {
  const create = sample.getSurvey().smp!.create!;
  const subSamples = lastVisit.samples.map(({ data }) =>
    create({ surveySample: sample, location: data.location ?? null })
  );
  sample.samples.push(...subSamples);
  sample.metadata[repeatedLocationsBlock.id] = lastVisit.id;
}

type Props = {
  lastVisit: Sample;
  onNew: () => void;
  onRepeat: () => void;
};

const RepeatSurveyCard = ({ lastVisit, onNew, onRepeat }: Props) => {
  const [showMap, setShowMap] = useState(false);
  const date = new Date(lastVisit.data.date || lastVisit.createdAt);

  return (
    <section className="rounded-list overflow-hidden">
      <div className="list-divider p-2">
        <div className="flex items-center gap-2">
          <IonIcon
            icon={refreshOutline}
            className="size-5"
            aria-hidden="true"
          />
          Repeat visit?
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="mt-1 mb-3 text-sm">
          You last surveyed here on <b>{dateFormatGB.format(date)}</b>. Use the
          same spots so this visit can be compared with the last one?
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            color="secondary"
            fill="outline"
            onPress={onNew}
            className="flex-1"
          >
            Start fresh
          </Button>
          <Button color="secondary" onPress={onRepeat} className="flex-1">
            Repeat
          </Button>
        </div>
        <Button
          color="secondary"
          fill="clear"
          className="mx-auto mt-2 min-h-11 px-2 py-1 text-sm text-secondary-900 underline underline-offset-2 data-[hovered=true]:bg-transparent data-[hovered=true]:text-secondary-800 data-[pressed=true]:bg-transparent"
          onPress={() => setShowMap(true)}
        >
          View last visit on the map
        </Button>
      </div>
      <LastVisitModal
        samples={lastVisit.samples}
        isOpen={showMap}
        onClose={() => setShowMap(false)}
      />
    </section>
  );
};

export default observer(RepeatSurveyCard);
