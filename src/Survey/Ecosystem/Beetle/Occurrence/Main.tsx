import { observer } from 'mobx-react';
import { useRouteMatch } from 'react-router';
import { Main, Block, Button, InfoMessage, type ChoiceValues } from '@flumens';
import Occurrence from 'models/occurrence';
import PhotoPicker from 'Components/PhotoPickers/PhotoPicker';
import OccurrenceSpeciesRow from 'Survey/common/Components/OccurrenceSpeciesRow';
import { occurrenceAbundanceAttr } from 'Survey/common/config';
import {
  UNKNOWN_BEETLE,
  beetleMeasuredLengthAttr,
  beetleSizeAttr,
  occurrenceCommentAttr,
} from '../config';

type Props = {
  occurrence: Occurrence;
  isDisabled: boolean;
  onDelete: () => void;
  onReidentify: () => void;
};

const OccurrenceMain = ({
  occurrence,
  isDisabled,
  onDelete,
  onReidentify,
}: Props) => {
  const { url } = useRouteMatch();

  const species = occurrence.getSpecies();
  const isUnidentified =
    !species || species.warehouseId === UNKNOWN_BEETLE.warehouseId;
  const showNoIdentification = isUnidentified && !occurrence.isIdentifying;

  const recordAttrs = { isDisabled, record: occurrence.data };

  return (
    <Main>
      <div className="m-2.5 flex flex-col gap-4 pb-5">
        <div className="rounded-list">
          <div className="list-divider flex items-center justify-between">
            <div>
              <span className="mr-2">1.</span> Photos
            </div>
            {!isDisabled && (
              <Button
                className="px-2 py-1 text-sm"
                onPress={onReidentify}
                isDisabled={
                  !occurrence.media.length || occurrence.isIdentifying
                }
              >
                {occurrence.isIdentifying ? 'Identifying…' : 'Re-identify'}
              </Button>
            )}
          </div>
          <PhotoPicker model={occurrence} />
          <InfoMessage inline>
            Add photos of the same beetle here. Use Add Species in the trap to
            record another beetle.
          </InfoMessage>
        </div>

        <div className="rounded-list">
          <div className="list-divider justify-start">
            <span className="mr-2">2.</span> Details
          </div>
          <OccurrenceSpeciesRow
            species={species}
            showNoIdentification={showNoIdentification}
            to={`${url}/species`}
            isDisabled={isDisabled}
          />

          <Block block={occurrenceAbundanceAttr} {...recordAttrs} />
          <Block
            block={beetleSizeAttr}
            record={occurrence.metadata}
            isDisabled={isDisabled}
            onChange={(value: ChoiceValues<typeof beetleSizeAttr.choices>) => {
              occurrence.metadata[beetleSizeAttr.id] = value;
              occurrence.save();
            }}
          />
          <Block
            block={beetleMeasuredLengthAttr}
            record={occurrence.metadata}
            isDisabled={isDisabled}
            onChange={(value: number | null) => {
              occurrence.metadata[beetleMeasuredLengthAttr.id] = value;
              occurrence.save();
            }}
          />

          <Block block={occurrenceCommentAttr} {...recordAttrs} />
        </div>

        {!isDisabled && (
          <Button
            color="danger"
            className="mx-auto mt-10 w-fit px-5 shadow-md"
            onPress={onDelete}
          >
            Delete
          </Button>
        )}
      </div>
    </Main>
  );
};

export default observer(OccurrenceMain);
