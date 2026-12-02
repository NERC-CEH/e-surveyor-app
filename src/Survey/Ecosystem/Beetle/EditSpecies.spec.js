import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useSample } from '@flumens';
import { NavContext } from '@ionic/react';
import TaxonSearch from 'common/Components/TaxonSearch';
import { MachineInvolvement } from 'Survey/common/config';
import EditSpecies from './EditSpecies';
import { NOT_A_BEETLE } from './config';

jest.mock('common/Components/TaxonSearch', () => jest.fn(() => null));
jest.mock('models/image', () => jest.fn());
jest.mock('models/occurrence', () => jest.fn());
jest.mock('models/sample', () => jest.fn());

jest.mock('@flumens', () => ({
  ...jest.requireActual('@flumens'),
  Page: ({ children }) => children,
  Header: () => null,
  Main: ({ children }) => children,
  Button: () => null,
  useSample: jest.fn(),
  useToast: () => ({ error: jest.fn() }),
}));

it('uses the beetle checklist and saves the selected species as manually identified', async () => {
  // Given
  const occurrence = { data: {} };
  const save = jest.fn().mockResolvedValue();
  const goBack = jest.fn();
  useSample.mockReturnValue({ subSample: { save }, occurrence });
  const root = createRoot(document.createElement('div'));
  await act(() =>
    root.render(
      createElement(
        NavContext.Provider,
        { value: { goBack } },
        createElement(EditSpecies)
      )
    )
  );

  // When
  const { list, onSpeciesSelected, children } = TaxonSearch.mock.lastCall[0];
  await act(() =>
    onSpeciesSelected({
      warehouseId: 617420,
      scientificName: 'Carabus violaceus',
      commonName: 'Violet ground beetle',
    })
  );
  await act(() => root.unmount());

  // Then
  expect(list).toBe('beetles');
  const [suggestions, manualChoices] = children;
  expect(suggestions.props.children).toBeUndefined();
  expect(
    manualChoices.props.children.map(choice => choice.props.children)
  ).toEqual([
    NOT_A_BEETLE.scientificName,
    'Unknown species',
    'Your record stays unidentified, with its photos available for verifiers to check after upload.',
  ]);
  expect(occurrence.data.taxon).toMatchObject({
    warehouseId: 617420,
    commonName: 'Violet ground beetle',
    machineInvolvement: MachineInvolvement.HUMAN,
  });
  expect(save).toHaveBeenCalledTimes(1);
  expect(goBack).toHaveBeenCalledTimes(1);
});
