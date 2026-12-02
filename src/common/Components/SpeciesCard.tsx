import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react';
import 'chart.js/auto';
import { earthOutline, checkmark } from 'ionicons/icons';
import { Gallery, device } from '@flumens';
import { IonIcon } from '@ionic/react';
import type { Taxon } from 'models/occurrence';
import type { Image as PlantNetImage } from 'models/occurrence/services/indiciaAI/plantNetResponse.d';
import InfoBackgroundMessage from 'Components/InfoBackgroundMessage';
import Doughnut from './Doughnut';

type Props = {
  species: Taxon;
  onSelect?: (species: Taxon) => void;
  selectedSpeciesByUser?: boolean;
};

const SpeciesCard = ({ species, onSelect, selectedSpeciesByUser }: Props) => {
  const [showGallery, setShowGallery] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);

  const hideGallery = () => {
    setShowGallery(false);
    setPhotoIndex(0);
  };

  const getGallery = () => {
    const showSpImages = (img: PlantNetImage) => ({
      src: img.url.m,
      w: 800,
      h: 800,
      author: img.author || '',
    });
    const items = species.images?.map(showSpImages) || [];

    return (
      <Gallery
        isOpen={showGallery}
        items={items}
        initialSlide={photoIndex}
        onClose={hideGallery}
      />
    );
  };

  const onSpeciesImageClicked = (index: number) => {
    setShowGallery(true);
    setPhotoIndex(index);
  };

  const getImage = (sp: PlantNetImage | null, index: number) => {
    if (!sp) {
      return (
        <div
          key={index}
          className="w-full rounded-[15px] bg-[#f1f1f1] px-0 py-[50%]"
        />
      );
    }

    return (
      <button
        key={sp.url.s}
        type="button"
        className="relative z-20 cursor-pointer rounded-[15px]"
        aria-label={`View photo ${index + 1} of ${species.commonName || species.scientificName}`}
        onClick={() => onSpeciesImageClicked(index)}
      >
        <img className="w-full rounded-[15px]" src={sp.url.s} alt="" />
      </button>
    );
  };

  const getImages = () => {
    const firstFourImages = species.images?.slice(0, 4) || [];
    const placeholderImages = new Array(4 - firstFourImages.length);
    placeholderImages.fill(null);

    return [...firstFourImages, ...placeholderImages].map(getImage);
  };

  const { commonName, scientificName } = species;
  const probability = species.probability || species.score || 0; // score for backward compatibility
  const images = species.images || [];
  const { isOnline } = device;

  const onSelectWrap = () => onSelect?.(species);

  let localStatus: ReactNode;
  if (species.recordCleaner === 'pass')
    localStatus = (
      <div className="flex w-full items-center justify-center border-b border-neutral-300 bg-primary-400/20 p-1 text-sm font-semibold text-neutral-800">
        Locally abundant
      </div>
    );

  if (species.recordCleaner === 'fail')
    localStatus = (
      <div className="flex w-full items-center justify-center border-b border-neutral-300 bg-neutral-100 p-1 text-sm font-semibold text-neutral-800">
        Locally absent
      </div>
    );

  return (
    <>
      {getGallery()}

      <div className="relative bg-white">
        {localStatus}

        <div className="flex w-full flex-col gap-2 p-3">
          <div className="flex justify-between gap-2">
            <div className="flex flex-col justify-center">
              <h3 className="font-semibold! my-0!">{commonName}</h3>
              <h3 className="italic opacity-70 my-0!">{scientificName}</h3>
            </div>

            {!selectedSpeciesByUser && <Doughnut probability={probability} />}

            {selectedSpeciesByUser && (
              <IonIcon
                icon={checkmark}
                size="large"
                className="my-auto"
                color="success"
              />
            )}
          </div>

          {!!images.length && isOnline && (
            <div className="grid grid-cols-4 gap-2">{getImages()}</div>
          )}

          {!species.warehouseId && (
            <InfoBackgroundMessage>
              This plant is not a UK native
              <IonIcon icon={earthOutline} />
            </InfoBackgroundMessage>
          )}
        </div>

        {onSelect && (
          <button
            type="button"
            className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700"
            aria-label={`Select ${commonName || scientificName}`}
            onClick={onSelectWrap}
          />
        )}
      </div>
    </>
  );
};

export default observer(SpeciesCard);
