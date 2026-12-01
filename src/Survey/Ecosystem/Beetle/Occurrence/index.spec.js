import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useAlert, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import Controller from '.';
import Main from './Main';

jest.mock('./Main', () => jest.fn(() => null));
jest.mock('models/app', () => ({ data: {} }));
jest.mock('models/user', () => ({ useUserStatusCheck: () => jest.fn() }));
jest.mock('@flumens', () => ({
  Page: ({ children }) => children,
  Header: () => null,
  useAlert: jest.fn(),
  useLoader: () => ({}),
  useSample: jest.fn(),
  useToast: () => ({ error: jest.fn() }),
}));

it('deletes the beetle and returns to the trap only after confirmation', async () => {
  // Given
  const destroy = jest.fn().mockResolvedValue();
  const goBack = jest.fn();
  const alert = jest.fn();
  useSample.mockReturnValue({ occurrence: { destroy, isDisabled: false } });
  useAlert.mockReturnValue(alert);
  renderToStaticMarkup(
    createElement(
      NavContext.Provider,
      { value: { goBack } },
      createElement(Controller)
    )
  );

  // When
  Main.mock.lastCall[0].onDelete();

  // Then
  expect(destroy).not.toHaveBeenCalled();
  const confirm = alert.mock.lastCall[0].buttons.find(
    button => button.role === 'destructive'
  );
  await confirm.handler();
  expect(destroy).toHaveBeenCalledTimes(1);
  expect(goBack).toHaveBeenCalledTimes(1);
});
