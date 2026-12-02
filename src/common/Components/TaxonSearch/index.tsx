import {
  type ForwardRefRenderFunction,
  type ReactNode,
  useImperativeHandle,
  useRef,
  useState,
  forwardRef,
} from 'react';
import { useToast } from '@flumens';
import {
  IonSearchbar,
  useIonViewDidEnter,
  type SearchbarCustomEvent,
} from '@ionic/react';
import type { Checklist } from 'helpers/preloadTaxa';
import Suggestions from './components/Suggestions';
import './styles.scss';
import searchTaxa, { type Species } from './utils/searchEngine';

export type { Species };

const MIN_SEARCH_LENGTH = 2;

type Props = {
  onSpeciesSelected: (species: Species, edit: boolean) => void;
  recordedTaxa?: number[];
  list?: Checklist;
  children?: ReactNode;
};

const TaxonSearch: ForwardRefRenderFunction<HTMLIonSearchbarElement, Props> = (
  { recordedTaxa = [], onSpeciesSelected, list = 'plants', children },
  ref
) => {
  const toast = useToast();
  const request = useRef(0);
  const input = useRef<HTMLIonSearchbarElement>(null);
  useImperativeHandle(ref, () => input.current!, []);

  const [searchPhrase, setSearchPhrase] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Species[] | null>(null);

  const onInputKeystroke = async (event: SearchbarCustomEvent) => {
    const current = ++request.current;
    const newSearchPhrase = (event.detail.value || '').toLowerCase();

    if (newSearchPhrase.length < MIN_SEARCH_LENGTH) {
      setSearchPhrase('');
      setSearchResults(null);
      return;
    }

    setSearchPhrase(newSearchPhrase);

    try {
      const results = await searchTaxa(newSearchPhrase, list);

      if (current !== request.current) return;

      const annotatedResults = results.map(result =>
        recordedTaxa.includes(result.preferredId || result.warehouseId)
          ? { ...result, isRecorded: true }
          : result
      );

      setSearchResults(annotatedResults);
    } catch {
      if (current !== request.current) return;

      setSearchResults(null);
      toast.error('Unable to search this species list. Please try again.');
    }
  };

  const onInputClear = () => {
    request.current += 1;
    setSearchPhrase('');
    setSearchResults(null);
  };

  const hasSuggestions = !!children;

  useIonViewDidEnter(() => {
    if (!hasSuggestions) input.current?.setFocus();
  }, [hasSuggestions]);

  return (
    <>
      <IonSearchbar
        id="taxon"
        ref={input}
        placeholder="Species name"
        debounce={300}
        onIonInput={onInputKeystroke}
        onIonClear={onInputClear}
        showCancelButton="never"
      />

      {!searchPhrase && children}

      <Suggestions
        searchResults={searchResults}
        searchPhrase={searchPhrase}
        onSpeciesSelected={onSpeciesSelected}
      />
    </>
  );
};

export default forwardRef(TaxonSearch);
