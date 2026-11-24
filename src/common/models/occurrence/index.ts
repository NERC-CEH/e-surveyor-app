import { IObservableArray, observable } from 'mobx';
import {
  Occurrence as OccurrenceOriginal,
  OccurrenceAttrs,
  type OccurrenceOptions,
  validateRemoteModel,
} from '@flumens';
import config from 'common/config';
import blackListedData from 'common/data/cacheRemote/uksi_plants_blacklist.json';
import beetleSurveyConfig from 'Survey/Ecosystem/Beetle/config';
import mothSurveyConfig, {
  UNKNOWN_SPECIES,
} from 'Survey/Ecosystem/Moth/config';
import {
  MachineInvolvement,
  occurrenceAbundanceAttr,
  Survey,
} from 'Survey/common/config';
import Media from '../image';
import Sample from '../sample';
import userModel from '../user';
import identifyImage from './services/indiciaAI';
import { IndiciaAISuggestion } from './services/indiciaAI/indiciaAIResponse.d';
import {
  Image,
  Species as PlantNetSpecies,
  Response as PlantNetResponse,
} from './services/indiciaAI/plantNetResponse.d';

const MOTH_IDENTIFICATION_THRESHOLD = 0.5;

type PlantNetTaxonAttrs = {
  images?: Image[];
};

export type Suggestion = {
  warehouseId: number;
  probability: number;
  score?: number;
  commonNames: string[];
  scientificName: string;
  tvk: string;
} & PlantNetTaxonAttrs;

type ClassifierAttributes = {
  probability: number;
  score?: number;
  version?: string;
  suggestions?: Suggestion[];
  machineInvolvement?: MachineInvolvement;
  recordCleaner?: IndiciaAISuggestion['record_cleaner'];
};

export type Taxon = Record<string, unknown> & {
  warehouseId: number;
  taxonGroupId?: number;
  preferredTaxaTaxonListId?: number;
  commonName?: string;
  commonNames?: string[];
  scientificName: string;
  foundInName?: 'scientificName' | 'commonName' | number;
  tvk: string;
} & ClassifierAttributes &
  PlantNetTaxonAttrs;

export type Data = Omit<OccurrenceAttrs, 'taxon'> & {
  taxon?: Taxon;
  [occurrenceAbundanceAttr.id]?: number;
};

export default class Occurrence extends OccurrenceOriginal<Data> {
  declare media: OccurrenceOriginal<Data>['media'] & IObservableArray<Media>;

  declare parent?: OccurrenceOriginal<Data>['parent'] & Sample;

  declare getSurvey: () => Survey;

  identification = observable({ identifying: false });

  validateRemote = validateRemoteModel;

  constructor(options: OccurrenceOptions<Data> = {}) {
    super({ ...options, Media });
  }

  getSpecies = () => this.data.taxon;

  async identify(group?: 'moth' | 'beetle' | 'plant') {
    if (!this.media.length)
      throw new Error('Occurrence media is missing for automatic ID.');

    if (!group) {
      const surveyId = this.parent?.data.surveyId;
      if (surveyId === beetleSurveyConfig.id) {
        group = 'beetle';
      } else if (surveyId === mothSurveyConfig.id) {
        group = 'moth';
      } else {
        group = 'plant';
      }
    }

    try {
      this.identification.identifying = true;

      switch (group) {
        case 'beetle':
          await this.identifyBeetle();
          break;
        case 'moth':
          await this.identifyMoth();
          break;
        default:
          await this.identifyPlant();
      }

      this.identification.identifying = false;
    } catch (error) {
      this.identification.identifying = false;
      throw error;
    }
  }

  async identifyBeetle() {
    await this.media[0].uploadFile();
    const url = this.media[0].getRemoteURL();

    const res = await identifyImage({
      model: 'waarneming',
      images: [url],
      url: config.backend.url,
      getAccessToken: () => userModel.getAccessToken(),
      listId: 280, // beetles
    });

    const { classifierVersion, suggestions } = res;

    const byScore = (sp1: Suggestion, sp2: Suggestion) =>
      sp2.probability - sp1.probability;
    suggestions.sort(byScore);

    this.media[0].data.identified = true;

    const topSuggestion = suggestions[0];
    const isNonUKSpecies = !Number.isFinite(topSuggestion?.warehouseId);
    if (!topSuggestion || isNonUKSpecies) return;

    const taxon: Taxon = {
      probability: topSuggestion.probability,
      warehouseId: topSuggestion.warehouseId,
      scientificName: topSuggestion.scientificName,
      commonName: topSuggestion.commonNames[0],
      machineInvolvement: MachineInvolvement.MACHINE,
      version: classifierVersion,
      suggestions,
      tvk: '',
    };

    this.data.taxon = taxon;

    // check if same species already exists in the trap
    const trap = this.parent;
    if (!trap) return; // Standalone identification has no parent record to save or merge into.

    const matchingSpecies = (occ: Occurrence) =>
      occ !== this && occ.data.taxon?.warehouseId === taxon.warehouseId;

    const existingOccurrence = trap.occurrences.find(matchingSpecies);

    if (existingOccurrence) {
      // merge photos
      while (this.media.length) {
        const photo = this.media.pop();
        if (photo) {
          existingOccurrence.media.push(photo);
        }
      }

      // increment abundance
      const abundanceAttrId = occurrenceAbundanceAttr.id;
      const currentAbundance = existingOccurrence.data[abundanceAttrId] || 1;
      existingOccurrence.data[abundanceAttrId] = currentAbundance + 1;

      existingOccurrence.save();

      // delete the new occurrence
      this.destroy();
      trap.save();
    } else {
      this.save();
    }
  }

  async identifyPlant() {
    const date = this.createdAt;
    const location =
      this.parent?.data.location ||
      this.parent?.parent?.data.location ||
      undefined;

    const upload = (img: Media) => img.uploadFile();
    await Promise.all(this.media.map(upload));

    const res = await identifyImage<PlantNetResponse>({
      model: 'plantnet',
      images: this.media.map(m => m.getRemoteURL()),
      url: config.backend.url,
      getAccessToken: () => userModel.getAccessToken(),
      listId: 15, // UKSI
      date,
      location,
    });

    const { classifierVersion, suggestions, raw } = res;

    const blacklisted = blackListedData.map(sp => sp.taxon);

    const getPlantNetImages = (taxon: string) =>
      raw?.results?.find(
        ({ species }: { species: PlantNetSpecies }) =>
          species.scientificNameWithoutAuthor === taxon
      )?.images || [];

    const cleanSuggestions = suggestions
      .filter(sp => !blacklisted.includes(sp.scientificName)) // blacklisted
      .filter(sp => sp.probability > 0.2) // high score
      .map(sp => ({ ...sp, images: getPlantNetImages(sp.scientificName) }));

    const attachSpecies = (media: Media) => {
      media.data.identified = true;
    };
    this.media.forEach(attachSpecies);

    const topSuggestion = cleanSuggestions[0];
    if (!topSuggestion) {
      this.data.taxon = undefined;
      return;
    }

    this.data.taxon = {
      probability: topSuggestion.probability,
      warehouseId: topSuggestion.warehouseId,
      scientificName: topSuggestion.scientificName,
      commonName: topSuggestion.commonNames[0],
      machineInvolvement: MachineInvolvement.MACHINE,
      version: classifierVersion,
      suggestions: cleanSuggestions,
      tvk: topSuggestion.tvk,
      recordCleaner: topSuggestion.recordCleaner,

      // plantNet-specific
      images: topSuggestion.images,
    };

    if (!this.isPersistent()) return;

    this.save();
  }

  async identifyMoth() {
    const photos = [...this.media];
    await Promise.all(photos.map(photo => photo.uploadFile()));

    const res = await identifyImage({
      model: 'waarneming',
      images: photos.map(photo => photo.getRemoteURL()),
      url: config.backend.url,
      getAccessToken: () => userModel.getAccessToken(),
      listId: 15, // UKSI
      taxonGroupId: 114, // moths
    });

    const { classifierVersion, suggestions } = res;

    const byScore = (sp1: Suggestion, sp2: Suggestion) =>
      sp2.probability - sp1.probability;
    suggestions.sort(byScore);

    photos.forEach(photo => {
      photo.data.identified = true;
    });

    const topSuggestion = suggestions[0];
    const isNonUKSpecies = !Number.isFinite(topSuggestion?.warehouseId);

    if (
      !topSuggestion ||
      isNonUKSpecies ||
      topSuggestion.probability < MOTH_IDENTIFICATION_THRESHOLD
    ) {
      this.data.taxon = UNKNOWN_SPECIES;
      return;
    }

    this.data.taxon = {
      probability: topSuggestion.probability,
      warehouseId: topSuggestion.warehouseId,
      scientificName: topSuggestion.scientificName,
      commonName: topSuggestion.commonNames[0],
      machineInvolvement: MachineInvolvement.MACHINE,
      version: classifierVersion,
      tvk: topSuggestion.tvk,
      suggestions,
    };

    // Standalone identification has no parent record to save.
    if (!this.isPersistent()) return;

    this.save();
  }

  isPersistent() {
    return !!this.parent;
  }

  canReIdentify() {
    if (!this.media.length) return false;

    const wasNotIdentified = (media: Media) => !media.data.identified;
    return this.media.some(wasNotIdentified);
  }

  get isIdentifying() {
    return this.identification.identifying;
  }

  getTaxonName() {
    const { taxon } = this.data;
    if (!taxon) return '';

    if (typeof taxon.foundInName === 'number')
      return taxon.commonNames?.[taxon.foundInName] || '';
    if (taxon.foundInName) return taxon[taxon.foundInName];

    return taxon.commonName || taxon.scientificName;
  }
}
