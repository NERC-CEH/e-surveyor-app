import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import MothTaxonSearch from 'Survey/Ecosystem/Moth/TaxonSearch';
import { UNKNOWN_SPECIES } from 'Survey/Ecosystem/Moth/config';
import { MachineInvolvement } from 'Survey/common/config';
import PlantTaxonSearch from './TaxonSearch';

jest.mock(
  'common/Components/TaxonSearch',
  () =>
    ({ children }) =>
      children
);
jest.mock(
  './TaxonSuggestions',
  () =>
    ({ children }) =>
      children
);
jest.mock('models/image', () => jest.fn());
jest.mock('models/occurrence', () => jest.fn());
jest.mock('models/sample', () => jest.fn());

jest.mock('@flumens', () => ({
  ...jest.requireActual('@flumens'),
  Page: ({ children }) => children,
  Header: () => null,
  Main: ({ children }) => children,
  useSample: jest.fn(),
  useToast: () => ({ error: jest.fn() }),
}));

it.each([
  ['plant', PlantTaxonSearch, 125442],
  ['moth', MothTaxonSearch, UNKNOWN_SPECIES.warehouseId],
])('saves Unknown as a manual choice for a %s', async (_name, Page, id) => {
  // Given
  const occurrence = { data: {}, getSpecies: () => occurrence.data.taxon };
  const save = jest.fn().mockResolvedValue();
  const goBack = jest.fn();
  useSample.mockReturnValue({
    sample: { save },
    subSample: { save },
    occurrence,
  });
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(() =>
    root.render(
      createElement(
        MemoryRouter,
        null,
        createElement(
          NavContext.Provider,
          { value: { goBack } },
          createElement(Page)
        )
      )
    )
  );
  const unknown = container.querySelector('ion-item');
  expect(unknown.textContent).toBe('Unknown species');

  // When
  await act(() => unknown.click());
  await act(() => root.unmount());

  // Then
  expect(occurrence.data.taxon).toMatchObject({
    warehouseId: id,
    commonName: 'Unknown',
    machineInvolvement: MachineInvolvement.HUMAN,
  });
  expect(save).toHaveBeenCalledTimes(1);
  expect(goBack).toHaveBeenCalledTimes(1);
});
