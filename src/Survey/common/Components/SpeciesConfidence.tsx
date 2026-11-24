import { checkmark } from 'ionicons/icons';
import { IonIcon } from '@ionic/react';
import Doughnut from 'common/Components/Doughnut';

type Props = {
  probability: number;
  isHumanSelected?: boolean;
};

const SpeciesConfidence = ({ probability, isHumanSelected }: Props) => {
  if (isHumanSelected) {
    return (
      <IonIcon
        icon={checkmark}
        size="large"
        color="success"
        role="img"
        aria-label="Selected by you"
        className="shrink-0"
      />
    );
  }

  return <Doughnut probability={probability} />;
};

export default SpeciesConfidence;
