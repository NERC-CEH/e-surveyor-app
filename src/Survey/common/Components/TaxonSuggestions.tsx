import type { ReactNode } from 'react';
import { toJS } from 'mobx';
import { observer } from 'mobx-react';
import type { Suggestion, Taxon } from 'models/occurrence';
import SpeciesList, { hasSpeciesSuggestions } from 'Components/SpeciesList';
import { MachineInvolvement } from 'Survey/common/config';

type Props = {
  taxon?: Taxon;
  onSelect: (taxon: Taxon) => void;
  children?: ReactNode;
};

const TaxonSuggestions = ({ taxon, onSelect, children }: Props) => {
  if (!children && !hasSpeciesSuggestions(taxon)) return null;

  const acceptSuggestion = (selected: Suggestion) => {
    const { commonNames, ...suggestion } = toJS(selected);
    const suggestions = taxon?.suggestions;
    const isTop =
      suggestions?.[0]?.scientificName === suggestion.scientificName;

    onSelect({
      ...suggestion,
      commonName: commonNames[0],
      probability: 1,
      suggestions,
      version: taxon?.version,
      machineInvolvement: isTop
        ? MachineInvolvement.HUMAN_ACCEPTED_PREFERRED
        : MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED,
    });
  };

  return (
    <div className="mx-2.5 mb-2 overflow-hidden rounded-lg border border-neutral-300">
      <SpeciesList suggestionsOnly taxon={taxon} onSelect={acceptSuggestion} />
      {children}
    </div>
  );
};

export default observer(TaxonSuggestions);
