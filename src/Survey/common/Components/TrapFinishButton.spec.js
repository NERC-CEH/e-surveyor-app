import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useAlert } from '@flumens';
import { NavContext } from '@ionic/react';
import beetleSurvey, { trapDaysAttr } from 'Survey/Ecosystem/Beetle/config';
import mothSurvey from 'Survey/Ecosystem/Moth/config';
import HeaderButton from './HeaderButton';
import TrapFinishButton from './TrapFinishButton';

jest.mock('./HeaderButton', () => jest.fn(() => null));
jest.mock('@flumens', () => ({
  ...jest.requireActual('@flumens'),
  useAlert: jest.fn(),
  useToast: () => ({ error: jest.fn() }),
}));

it.each([beetleSurvey, mothSurvey])(
  'validates a $name trap before saving and going back',
  async survey => {
    // Given
    const sample = survey.create();
    const trap = survey.smp.create({
      location: { latitude: 51.5, longitude: -0.1 },
    });
    sample.samples.push(trap);
    trap.data.date = '2026-05-01';
    trap.data[trapDaysAttr.id] = 1;
    const save = jest.spyOn(sample, 'save').mockResolvedValue();
    const alert = jest.fn();
    const goBack = jest.fn();
    useAlert.mockReturnValue(alert);
    renderToStaticMarkup(
      createElement(
        NavContext.Provider,
        { value: { goBack } },
        createElement(TrapFinishButton, { trap })
      )
    );
    const { onClick, isInvalid } = HeaderButton.mock.lastCall[0];

    // When / Then: an empty trap must be explicitly confirmed.
    await onClick();
    expect(isInvalid).toBe(true);
    expect(alert).toHaveBeenCalledWith(
      expect.objectContaining({ header: 'Trap incomplete' })
    );
    expect(trap.metadata.saved).toBeUndefined();
    expect(save).not.toHaveBeenCalled();
    expect(goBack).not.toHaveBeenCalled();

    // When
    trap.metadata.nothingCaught = true;
    await onClick();

    // Then
    expect(trap.metadata.saved).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
    expect(goBack).toHaveBeenCalledTimes(1);
  }
);
