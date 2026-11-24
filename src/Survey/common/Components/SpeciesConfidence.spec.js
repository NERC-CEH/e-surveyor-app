import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Doughnut from 'common/Components/Doughnut';
import SpeciesConfidence from './SpeciesConfidence';

jest.mock('common/Components/Doughnut', () => jest.fn(() => null));

describe('species confidence', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows an accessible tick instead of confidence for human selections', () => {
    // Given
    const props = {
      probability: 1,
      isHumanSelected: true,
    };

    // When
    const markup = renderToStaticMarkup(
      createElement(SpeciesConfidence, props)
    );

    // Then
    expect(markup).toContain('aria-label="Selected by you"');
    expect(markup).toContain('role="img"');
    expect(Doughnut).not.toHaveBeenCalled();
  });

  it.each([undefined, false])(
    'preserves confidence when human selection is %p',
    isHumanSelected => {
      // Given
      const probability = 0.75;

      // When
      const markup = renderToStaticMarkup(
        createElement(SpeciesConfidence, { probability, isHumanSelected })
      );

      // Then
      expect(markup).not.toContain('Selected by you');
      expect(Doughnut.mock.calls[0][0]).toEqual({ probability });
    }
  );
});
