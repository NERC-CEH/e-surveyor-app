import { useContext } from 'react';
import { observer } from 'mobx-react';
import { useToast } from '@flumens';
import { NavContext } from '@ionic/react';
import { useValidateCheck, type default as Sample } from 'models/sample';
import HeaderButton from './HeaderButton';

const TrapFinishButton = ({ trap }: { trap: Sample }) => {
  const { goBack } = useContext(NavContext);
  const toast = useToast();
  const validate = useValidateCheck(trap, 'Trap incomplete');

  if (trap.isDisabled || trap.metadata.saved) return null;

  const onFinish = async () => {
    if (trap.isDisabled || trap.metadata.saved || !validate()) return;

    const { saved } = trap.metadata;
    trap.metadata.saved = true;

    try {
      await (trap.parent ?? trap).save();
    } catch (error) {
      trap.metadata.saved = saved;
      toast.error(error);
      return;
    }

    goBack();
  };

  return (
    <HeaderButton onClick={onFinish} isInvalid={!!trap.validateRemote()}>
      Finish
    </HeaderButton>
  );
};

export default observer(TrapFinishButton);
