import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import SpeciesCard from './SpeciesCard';

jest.mock('@flumens', () => ({
  device: { isOnline: true },
  Gallery: ({ isOpen }) => (isOpen ? 'Photo gallery open' : null),
}));
jest.mock('@ionic/react', () => ({ IonIcon: () => null }));
jest.mock('Components/InfoBackgroundMessage', () => () => null);
jest.mock('./Doughnut', () => () => null);

it('opens the photo gallery without selecting, and selects from the rest of the card', () => {
  const species = {
    warehouseId: 123,
    commonName: 'Wild Teasel',
    images: [{ url: { s: '/thumb.jpg', m: '/large.jpg' } }],
  };
  const onSelect = jest.fn();
  const container = document.createElement('div');
  const root = createRoot(container);

  act(() => root.render(createElement(SpeciesCard, { species, onSelect })));

  const photo = container.querySelector(
    'button[aria-label="View photo 1 of Wild Teasel"]'
  );
  act(() => photo.click());
  expect(container.textContent).toContain('Photo gallery open');
  expect(onSelect).not.toHaveBeenCalled();

  const button = container.querySelector(
    'button[aria-label="Select Wild Teasel"]'
  );
  expect(button.classList.contains('inset-0')).toBe(true);
  expect(container.textContent).not.toContain('This is My Plant');
  act(() => button.click());
  expect(onSelect).toHaveBeenCalledWith(species);
  act(() => root.unmount());
});
