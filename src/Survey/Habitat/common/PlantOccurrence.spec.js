import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { Button, useAlert, useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import PlantOccurrence from './PlantOccurrence';

jest.mock('Components/PhotoPickers/PhotoPicker', () => () => null);
jest.mock('Survey/common/Components/OccurrenceSpeciesRow', () => () => null);
jest.mock('@flumens', () => ({
  Page: ({ children }) => children,
  Header: () => null,
  Main: ({ children }) => children,
  Block: () => null,
  Button: jest.fn(() => null),
  useAlert: jest.fn(),
  useSample: jest.fn(),
  useToast: () => ({ error: jest.fn() }),
}));

const renderPage = goBack =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(
        NavContext.Provider,
        { value: { goBack } },
        createElement(PlantOccurrence)
      )
    )
  );

const findDeleteButton = () =>
  Button.mock.calls.find(([props]) => props.children === 'Delete')?.[0];

beforeEach(() => jest.clearAllMocks());

it('deletes the plant record only after confirmation and returns to the survey', async () => {
  // Given
  const destroy = jest.fn().mockResolvedValue();
  const goBack = jest.fn();
  const alert = jest.fn();
  useSample.mockReturnValue({
    occurrence: { destroy, getSpecies: jest.fn(), media: [] },
  });
  useAlert.mockReturnValue(alert);
  renderPage(goBack);

  // When
  findDeleteButton().onPress();

  // Then
  expect(destroy).not.toHaveBeenCalled();
  expect(goBack).not.toHaveBeenCalled();

  // When
  const confirm = alert.mock.lastCall[0].buttons.find(
    button => button.role === 'destructive'
  );
  await confirm.handler();

  // Then
  expect(destroy).toHaveBeenCalledTimes(1);
  expect(goBack).toHaveBeenCalledTimes(1);
});

it('hides Delete for an uploaded plant record', () => {
  // Given
  useSample.mockReturnValue({
    occurrence: { isDisabled: true, getSpecies: jest.fn() },
  });

  // When
  renderPage(jest.fn());

  // Then
  expect(findDeleteButton()).toBeUndefined();
});
