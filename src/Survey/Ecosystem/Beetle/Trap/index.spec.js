import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useSample } from '@flumens';
import { occurrenceAbundanceAttr } from 'Survey/common/config';
import Trap from '.';
import Main from './Main';

jest.mock('./Main', () => jest.fn(() => null));
jest.mock('Survey/common/Components/TrapFinishButton', () => () => null);
jest.mock('common/helpers/useHeaderScroll', () => () => ({}));
jest.mock('models/app', () => ({ data: {} }));
jest.mock('models/image', () => ({ getImageModel: jest.fn() }));
jest.mock('Components/PhotoPickers/PhotoPicker', () => ({
  usePromptImageSource: () => async () => false,
}));
jest.mock('Survey/common/config', () => ({
  occurrenceAbundanceAttr: { id: 'occAttr:1218' },
}));
jest.mock('@flumens', () => ({
  Page: ({ children }) => children,
  Header: () => null,
  captureImage: async () => ['beetle.jpg'],
  device: { isOnline: true },
  useAlert: () => jest.fn(),
  useSample: jest.fn(),
  useToast: () => ({ error: jest.fn() }),
}));

it('keeps a newly identified beetle separate from an existing record of the same species', async () => {
  // Given
  const { id: abundance } = occurrenceAbundanceAttr;
  const taxon = { warehouseId: 617420 };
  const existing = { data: { taxon, [abundance]: 2 }, media: [] };
  const photo = {};
  const occurrence = {
    data: {},
    media: [photo],
    identify: jest.fn().mockImplementation(async () => {
      occurrence.data.taxon = taxon;
    }),
    destroy: jest.fn(),
  };
  const survey = { smp: { occ: { create: () => occurrence } } };
  const subSample = {
    metadata: {},
    occurrences: [existing],
    parent: { getSurvey: () => survey },
    save: jest.fn(),
    getPrettyName: () => 'Trap #1',
  };
  useSample.mockReturnValue({ subSample });
  renderToStaticMarkup(createElement(Trap));

  // When
  await Main.mock.lastCall[0].onAddNewSpecies();

  // Then
  expect(occurrence.identify).toHaveBeenCalledWith('beetle');
  expect(subSample.occurrences).toEqual([existing, occurrence]);
  expect(existing.data[abundance]).toBe(2);
  expect(existing.media).toHaveLength(0);
  expect(occurrence.media).toEqual([photo]);
  expect(occurrence.destroy).not.toHaveBeenCalled();
});
