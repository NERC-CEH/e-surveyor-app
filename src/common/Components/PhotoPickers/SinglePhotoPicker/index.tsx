import { type ComponentProps, type MouseEventHandler, useState } from 'react';
import { observer } from 'mobx-react';
import { close, cropOutline } from 'ionicons/icons';
import {
  captureImage,
  deleteFile,
  ImageCropper,
  InfoBackgroundMessage,
  saveFile,
  URL,
} from '@flumens';
import { IonButton, IonIcon } from '@ionic/react';
import Media from 'models/image';
import Occurrence from 'models/occurrence';
import Sample from 'models/sample';
import SinglePhotoPicker from './SinglePhotoPicker';

type Props = {
  model: Sample | Occurrence;
  maxImages?: number;
  allowToCrop?: boolean;
  disabled?: boolean;
  caption?: string;
} & Omit<
  ComponentProps<typeof SinglePhotoPicker>,
  'model' | 'onAddNew' | 'isDisabled' | 'Image'
>;

const AppPhotoPicker = ({
  model,
  allowToCrop,
  maxImages,
  disabled,
  caption,
  ...restProps
}: Props) => {
  async function onAddNew(shouldUseCamera: boolean) {
    const [image] = await captureImage({
      camera: shouldUseCamera,
    });

    if (!image) return;

    const imageModel = await Media.getImageModel(image);
    if (caption) {
      imageModel.data.caption = caption;
    }

    const imageArray = Array.isArray(imageModel) ? imageModel : [imageModel];
    model.media.push(...imageArray);

    model.save();
  }

  const [editImage, setEditImage] = useState<Media>();

  const onDoneEdit = async (image: URL) => {
    if (!editImage) return;

    // save the new image and delete the old one
    const oldFileName = editImage.getURL().split('/').pop();
    if (!oldFileName) throw new Error('Image filename is missing.');

    const extension = oldFileName.split('.').pop() || 'jpg';
    const newFileName = `${Date.now()}.${extension}`;
    await deleteFile(oldFileName);
    image = await saveFile(image, newFileName);

    const newImageModel = await Media.getImageModel(image);
    Object.assign(editImage?.data, newImageModel.data);
    delete editImage.data.queued;
    editImage.syncedAt = undefined;
    if (editImage.isPersistent) {
      if (editImage.isPersistent()) editImage.save();
    } else {
      editImage.save();
    }

    setEditImage(undefined);
  };

  const onCancelEdit = () => setEditImage(undefined);

  const isDisabled = disabled || (model.parent && model.isDisabled);
  const maxPicsReached = !!maxImages && model.media.length >= maxImages;

  // eslint-disable-next-line react/no-unstable-nested-components
  const ImageWithCropping = ({
    media,
    onDelete,
    onClick,
  }: {
    media: Media;
    onDelete: () => void;
    onClick?: MouseEventHandler<HTMLImageElement>;
  }) => {
    const cropImage = () => {
      setEditImage(media);
    };

    return (
      <div className="img">
        {!isDisabled && (
          <IonButton fill="clear" className="delete" onClick={onDelete}>
            <IonIcon icon={close} />
          </IonButton>
        )}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <img src={media.getURL()} onClick={onClick} />
        {!isDisabled && allowToCrop && (
          <IonButton className="crop-button" onClick={cropImage}>
            <IonIcon icon={cropOutline} />
          </IonButton>
        )}
      </div>
    );
  };

  return (
    <>
      <SinglePhotoPicker
        onAddNew={onAddNew}
        model={model}
        Image={ImageWithCropping}
        isDisabled={isDisabled || maxPicsReached}
        caption={caption}
        {...restProps}
      />
      {allowToCrop && (
        <ImageCropper
          image={editImage?.getURL()}
          onDone={onDoneEdit}
          onCancel={onCancelEdit}
        >
          <InfoBackgroundMessage className="z-10 mx-auto mt-[calc(var(--ion-safe-area-top,0)+10px)] w-fit max-w-[90%]">
            Place your tray at the center of the frame.
          </InfoBackgroundMessage>
        </ImageCropper>
      )}
    </>
  );
};

export default observer(AppPhotoPicker);
