import { observer } from 'mobx-react';
import { closeOutline, pinOutline } from 'ionicons/icons';
import { Marker } from 'react-map-gl/mapbox';
import {
  Badge,
  Button,
  Main,
  MapContainer,
  prettyPrintLocation,
} from '@flumens';
import { IonIcon, IonModal } from '@ionic/react';
import config from 'common/config';
import { hasCoordinates } from 'common/helpers/location';
import type Sample from 'models/sample';

const SHEET_BREAKPOINT = 0.85;

type Props = {
  samples: readonly Sample[];
  isOpen: boolean;
  onClose: () => void;
};

const LastVisitModal = ({ samples, isOpen, onClose }: Props) => {
  const subSamples = samples.map((sample, index) => {
    const { location } = sample.data;

    return {
      sample,
      number: index + 1,
      location: hasCoordinates(location) ? location : undefined,
    };
  });
  const spots = subSamples.flatMap(({ sample, number, location }) =>
    location
      ? [
          {
            cid: sample.cid,
            number,
            latitude: location.latitude,
            longitude: location.longitude,
          },
        ]
      : []
  );
  const latitudes = spots.map(spot => spot.latitude);
  const longitudes = spots.map(spot => spot.longitude);

  return (
    <IonModal
      isOpen={isOpen}
      onDidDismiss={onClose}
      breakpoints={[0, SHEET_BREAKPOINT, 1]}
      initialBreakpoint={SHEET_BREAKPOINT}
      expandToScroll={false}
      aria-label="Last visit"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <h2 className="m-0 text-xl font-semibold">Last visit</h2>
        <Button
          fill="clear"
          shape="round"
          aria-label="Close last visit"
          onPress={onClose}
          className="h-11 w-11 p-0"
        >
          <IonIcon icon={closeOutline} className="size-6" aria-hidden="true" />
        </Button>
      </div>
      <Main className="pt-ion-0">
        <div className="h-64 sm:h-80">
          <MapContainer
            accessToken={config.map.mapboxApiKey}
            mapStyle="mapbox://styles/mapbox/satellite-streets-v10"
            initialViewState={
              spots.length
                ? {
                    bounds: [
                      [Math.min(...longitudes), Math.min(...latitudes)],
                      [Math.max(...longitudes), Math.max(...latitudes)],
                    ],
                    fitBoundsOptions: { padding: 48, maxZoom: 17 },
                  }
                : undefined
            }
          >
            {spots.map(({ cid, number, latitude, longitude }) => (
              <Marker key={cid} latitude={latitude} longitude={longitude}>
                <span
                  aria-hidden="true"
                  className="grid size-7 place-items-center rounded-full border-2 border-sky-700 bg-white text-sm font-bold text-sky-900 shadow"
                >
                  {number}
                </span>
              </Marker>
            ))}
          </MapContainer>
        </div>
        <ol className="m-0 list-none space-y-2 px-4 py-3">
          {subSamples.map(({ sample, number, location }) => (
            <li
              key={sample.cid}
              className="rounded-lg border border-neutral-200 bg-white px-4 py-3"
            >
              <h3 className="m-0 text-base font-semibold">
                {sample.getPrettyName() || `Sample #${number}`}
              </h3>
              {location ? (
                <Badge
                  size="small"
                  className="mt-1"
                  prefix={<IonIcon icon={pinOutline} aria-hidden="true" />}
                  skipTranslation
                >
                  {prettyPrintLocation(location) ||
                    `${location.latitude}, ${location.longitude}`}
                </Badge>
              ) : (
                <p className="mt-1 mb-0 text-sm text-neutral-600">
                  No location recorded
                </p>
              )}
            </li>
          ))}
        </ol>
      </Main>
    </IonModal>
  );
};

export default observer(LastVisitModal);
