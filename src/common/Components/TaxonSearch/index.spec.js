import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useToast } from '@flumens';
import { IonSearchbar } from '@ionic/react';
import TaxonSearch from '.';
import Suggestions from './components/Suggestions';
import searchTaxa from './utils/searchEngine';

jest.mock('@flumens', () => ({ useToast: jest.fn() }));
jest.mock('@ionic/react', () => ({
  IonSearchbar: jest.fn(() => null),
  useIonViewDidEnter: jest.fn(),
}));
jest.mock('./components/Suggestions', () => jest.fn(() => null));
jest.mock('./utils/searchEngine', () => jest.fn());

const species = { warehouseId: 1, preferredId: 2, scientificName: 'Test' };
const errorToast = jest.fn();
let root;
let container;

const inputProps = () => IonSearchbar.mock.calls.at(-1)[0];
const suggestionsProps = () => Suggestions.mock.calls.at(-1)[0];

beforeEach(() => {
  jest.resetAllMocks();
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  useToast.mockReturnValue({ error: errorToast });
  container = document.createElement('div');
  root = createRoot(container);
  act(() =>
    root.render(
      createElement(TaxonSearch, {
        recordedTaxa: [2],
        onSpeciesSelected: jest.fn(),
      })
    )
  );
});

afterEach(() => {
  act(() => root.unmount());
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

it('normalizes the phrase and marks recorded preferred taxa', async () => {
  // Given
  searchTaxa.mockResolvedValue([species]);

  // When
  await act(async () => inputProps().onIonInput({ detail: { value: 'TEST' } }));

  // Then
  expect(searchTaxa).toHaveBeenCalledWith('test', 'plants');
  expect(suggestionsProps()).toMatchObject({
    searchPhrase: 'test',
    searchResults: [{ ...species, isRecorded: true }],
  });
});

it.each(['clear', 'short input'])(
  'ignores pending results after %s',
  async action => {
    // Given
    let release;
    searchTaxa.mockReturnValue(
      new Promise(resolve => {
        release = resolve;
      })
    );
    const pending = inputProps().onIonInput({ detail: { value: 'test' } });

    // When
    await act(async () => {
      if (action === 'clear') {
        inputProps().onIonClear();
      } else {
        await inputProps().onIonInput({ detail: { value: 't' } });
      }
      release([species]);
      await pending;
    });

    // Then
    expect(suggestionsProps().searchResults).toBeNull();
    expect(errorToast).not.toHaveBeenCalled();
  }
);

it('reports search failures', async () => {
  // Given
  searchTaxa.mockRejectedValue(new Error('Import failed'));

  // When
  await act(async () => inputProps().onIonInput({ detail: { value: 'test' } }));

  // Then
  expect(suggestionsProps().searchResults).toBeNull();
  expect(errorToast).toHaveBeenCalledWith(
    'Unable to search this species list. Please try again.'
  );
});
