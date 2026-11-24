import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { occurrenceAbundanceAttr } from 'Survey/common/config';
import ReportMain from '.';

jest.mock('models/image', () => jest.fn());
jest.mock('models/occurrence', () => jest.fn());
jest.mock('models/sample', () => jest.fn());
jest.mock('./HabitatCountBadge', () => () => null);
jest.mock('./HostPlantBadge', () => () => null);
jest.mock('./LocalRarityBadge', () => () => null);
jest.mock('./NationalRarityBadge', () => () => null);
jest.mock('./NewnessBadges', () => () => null);
jest.mock('@flumens', () => ({
  ...jest.requireActual('@flumens'),
  Main: ({ children }) => children,
}));

const makeOccurrence = (scientificName, abundance) => ({
  data: {
    taxon: { scientificName },
    [occurrenceAbundanceAttr.id]: abundance,
  },
  media: [],
});

const renderReport = sample => {
  const container = document.createElement('div');
  container.innerHTML = renderToStaticMarkup(
    createElement(ReportMain, { sample, newnessMap: {} })
  );
  return container;
};

describe('moth report abundance', () => {
  it('sums abundance across traps and sorts species cards by individuals', () => {
    // Given
    const sample = {
      data: {},
      samples: [
        {
          occurrences: [
            makeOccurrence('Noctua pronuba', 2),
            makeOccurrence('Arctia caja', 5),
          ],
        },
        { occurrences: [makeOccurrence('Noctua pronuba', 1)] },
      ],
    };

    // When
    const report = renderReport(sample);

    // Then
    expect(report.querySelectorAll('.text-lg')[0].textContent).toBe('8');
    expect(report.querySelectorAll('.text-lg')[1].textContent).toBe('2');
    const cards = [...report.querySelectorAll('.list-avatar')].map(
      avatar => avatar.parentElement.parentElement
    );
    expect(
      cards.map(card => card.querySelector('.italic').textContent)
    ).toEqual(['Arctia caja', 'Noctua pronuba']);
    expect(
      cards.map(
        card =>
          card.querySelector('.list-avatar').nextElementSibling.textContent
      )
    ).toEqual(['5', '3']);
  });

  it('counts legacy records with no abundance as one individual', () => {
    // Given
    const sample = {
      data: {},
      samples: [{ occurrences: [makeOccurrence('Arctia caja')] }],
    };

    // When
    const report = renderReport(sample);

    // Then
    expect(report.querySelector('.text-lg').textContent).toBe('1');
    expect(report.querySelector('.list-avatar').parentElement.textContent).toBe(
      '1'
    );
  });

  it('shows zero individuals for an empty trap', () => {
    // Given
    const sample = { data: {}, samples: [{ occurrences: [] }] };

    // When
    const report = renderReport(sample);

    // Then
    expect(report.querySelector('.text-lg').textContent).toBe('0');
    expect(report.querySelectorAll('.list-avatar')).toHaveLength(0);
  });
});
