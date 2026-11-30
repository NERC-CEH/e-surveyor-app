import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Main from './Main';

jest.mock('react-router', () => ({ useHistory: () => ({}) }));
jest.mock('@flumens', () => ({
  Button: ({ children }) => children,
  Main: ({ children }) => children,
}));
jest.mock('common/helpers/useHeaderScroll', () => () => ({}));
jest.mock(
  'Components/InfoBackgroundMessage',
  () =>
    ({ children }) =>
      children
);
jest.mock('Survey/common/Components/LocationCard', () => () => null);
jest.mock('Survey/common/Components/StarsBackground', () => () => null);
jest.mock('Survey/common/Components/TrapListItem', () => () => null);
jest.mock(
  'Survey/common/Components/UploadedRecordInfoMessage',
  () => () => null
);
jest.mock('../config', () => ({}));

it('shows the trap controls and empty message only when no repeat panel is present', () => {
  // Given
  const sample = { data: {}, samples: [] };

  // When
  const pending = renderToStaticMarkup(
    createElement(Main, { sample, repeatVisit: 'Repeat visit' })
  );
  const ready = renderToStaticMarkup(createElement(Main, { sample }));

  // Then
  expect(pending).toContain('Repeat visit');
  expect(pending).not.toContain('Add trap');
  expect(pending).not.toContain('Your trap list is empty');
  expect(ready).toContain('Add trap');
  expect(ready).toContain('Your trap list is empty');
});
