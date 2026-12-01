import { createElement } from 'react';
import { Doughnut as DoughnutChart } from 'react-chartjs-2';
import { renderToStaticMarkup } from 'react-dom/server';
import Doughnut from './Doughnut';

jest.mock('react-chartjs-2', () => ({ Doughnut: jest.fn(() => null) }));

it.each([
  [0.2, '#ff4e46', 20],
  [0.499, '#ff4e46', 49],
  [0.5, '#ffbc5e', 50],
  [0.699, '#ffbc5e', 69],
  [0.7, '#4b9a43', 70],
  [1, '#4b9a43', 100],
])('shows %p in the right confidence band', (probability, color, percent) => {
  // When
  const markup = renderToStaticMarkup(createElement(Doughnut, { probability }));

  // Then
  const { data } = DoughnutChart.mock.lastCall[0];
  expect(data.datasets[0].backgroundColor[0]).toBe(color);
  expect(markup).toContain(`>${percent}%<`);
});
