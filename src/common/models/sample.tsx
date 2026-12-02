import { IObservableArray, reaction } from 'mobx';
import {
  device,
  ModelValidationMessage,
  useAlert,
  SampleModel,
  SampleData,
  SampleOptions,
  SampleMetadata,
  ChoiceValues,
  type Location,
} from '@flumens';
import config from 'common/config';
import appModel from 'models/app';
import userModel from 'models/user';
import { SpeciesNames } from 'Components/ReportView/helpers';
import beetleSurveyConfig, {
  trapDaysAttr,
  trapDisturbanceAttr,
  trapWeatherAttr,
} from 'Survey/Ecosystem/Beetle/config';
import mothSurveyConfig, {
  type trapLightTypeAttr,
} from 'Survey/Ecosystem/Moth/config';
import pointSurveyConfig from 'Survey/Habitat/Free/config';
import transectSurveyConfig from 'Survey/Habitat/Structured/config';
import soilSurveyConfig, {
  SOMIDAttr,
  coverCropAttr,
  labClayAttr,
  labSandAttr,
  labSiltAttr,
  landUseAttr,
  landUseOtherAttr,
  prevCoverCropAttr,
  sampleNameAttr,
  wormCountAttr,
} from 'Survey/Soil/Generic/config';
import { dateAttr, MachineInvolvement, Survey } from 'Survey/common/config';
import type repeatedLocationsBlock from 'Survey/common/repeatedLocations';
import plantInteractions, { Interaction } from '../data/plant_interactions';
import GPSExtension from './GPSExt';
import Media from './image';
import Occurrence from './occurrence';
import { samplesStore } from './store';

type SoilSubSampleType = 'worms' | 'som' | 'vsa';

type Metadata = SampleMetadata & {
  deleted?: boolean;
  /**
   * If the sample was saved and ready for upload.
   */
  saved?: boolean;
  repeatVisitChosen?: boolean;
  [repeatedLocationsBlock.id]?: string;
  nothingCaught?: boolean;
  noPlantsFound?: boolean;
  // Keep these local until the warehouse has matching sample attributes.
  trapDisturbance?: ChoiceValues<typeof trapDisturbanceAttr.choices>;
  trapWeather?: ChoiceValues<typeof trapWeatherAttr.choices>;
  trapLightType?: ChoiceValues<typeof trapLightTypeAttr.choices>;
  /**
   * If the sample has basic top-level details entered.
   * Doesn't mean the details aren't changed and are valid though.
   */
  completedDetails?: boolean;
  /**
   * Soil survey sub-samples.
   */
  type?: SoilSubSampleType;
  survey?: Survey['name'] | 'point' | 'transect';
};

const cropAttrId = 'crop-1';

export type Data = SampleData & {
  [dateAttr.id]?: string;

  // eslint-disable-next-line @typescript-eslint/naming-convention
  survey_id?: number;
  habitat?: string | null;
  name?: string | null;
  type?: string;
  steps?: number;
  quadrats?: number;
  location?: (Partial<Location> & Record<string, unknown>) | null;

  // beetle survey
  [trapDaysAttr.id]?: number | null;

  // moth survey
  surveyEndTime?: string;
  otherHabitat?: string;

  // soil survey
  [landUseAttr.id]?: ChoiceValues<typeof landUseAttr.choices>[];
  [coverCropAttr.id]?: ChoiceValues<typeof coverCropAttr.choices>[];
  [prevCoverCropAttr.id]?: ChoiceValues<typeof prevCoverCropAttr.choices>[];
  [landUseOtherAttr.id]?: string;
  [cropAttrId]?: string;
  [wormCountAttr.id]?: number;
  [SOMIDAttr.id]?: string;
  [sampleNameAttr.id]?: string;
  [labSandAttr.id]?: number;
  [labSiltAttr.id]?: number;
  [labClayAttr.id]?: number;
};

export default class Sample extends SampleModel<Data, Metadata> {
  static getSupportedSpeciesList(plants: SpeciesNames[]) {
    const pollinators: Interaction[] = [];

    const getList = ([name]: SpeciesNames) => {
      const byPlantName = ({ plant }: Interaction) => plant === name;
      const sp = plantInteractions.filter(byPlantName);
      if (!sp.length) {
        return;
      }

      pollinators.push(...sp);
    };

    plants.forEach(getList);

    return pollinators;
  }

  static getUniqueSupportedSpecies(plants: SpeciesNames[]): Interaction[] {
    const pollinators = Sample.getSupportedSpeciesList(plants);

    const getPollinatorName = ({ pollinator }: Interaction) => pollinator;

    const getPollinatorProfile = (pollinatorName: string) => {
      const matchingPollinatorName = ({ pollinator }: Interaction) =>
        pollinator === pollinatorName;

      return pollinators.find(matchingPollinatorName);
    };

    const pollinatorsNameList = pollinators.map(getPollinatorName);
    const uniquePollinatorsNameList = Array.from(new Set(pollinatorsNameList));

    const nonEmpty = (
      interaction: Interaction | undefined
    ): interaction is Interaction => !!interaction;
    return uniquePollinatorsNameList.map(getPollinatorProfile).filter(nonEmpty);
  }

  declare occurrences: IObservableArray<Occurrence>;

  declare samples: IObservableArray<Sample>;

  declare media: IObservableArray<Media>;

  declare parent?: Sample;

  declare survey: Survey;

  startGPS!: (
    newLocation: (loc: {
      latitude: number;
      longitude: number;
      accuracy?: number;
    }) => void,
    accuracyLimit?: number
  ) => Promise<void>;

  declare stopGPS: () => void;

  declare isGPSRunning: () => boolean;

  constructor(options: SampleOptions<Data, Metadata>) {
    super({
      ...options,
      url: config.backend.indicia.url,
      getAccessToken: () => userModel.getAccessToken(),
      Occurrence,
      Media,
      store: samplesStore,
    });

    const surveyConfigs: Record<number, Survey> = {
      [pointSurveyConfig.id]: pointSurveyConfig,
      [transectSurveyConfig.id]: transectSurveyConfig,
      [beetleSurveyConfig.id]: beetleSurveyConfig,
      [mothSurveyConfig.id]: mothSurveyConfig,
      [soilSurveyConfig.id]: soilSurveyConfig,
    };

    const surveyConfigsByName: Record<
      NonNullable<Metadata['survey']>,
      Survey
    > = {
      point: pointSurveyConfig,
      'habitat-free': pointSurveyConfig,
      transect: transectSurveyConfig,
      'habitat-structured': transectSurveyConfig,
      beetle: beetleSurveyConfig,
      moth: mothSurveyConfig,
      soil: soilSurveyConfig,
    };

    const surveyId = this.data.surveyId ?? this.data.survey_id;
    this.survey =
      surveyConfigs[Number(surveyId) || 0] ||
      (this.metadata.survey
        ? surveyConfigsByName[this.metadata.survey]
        : undefined);

    if (!this.survey)
      throw new Error(`Survey config was missing ${this.data.surveyId}`);

    this.data.surveyId = this.survey.id;

    Object.assign(this, GPSExtension());

    // listen for network update
    const autoIdentifyIfCameOnline = (isOnline?: boolean) => {
      const { useAutoIDWhenBackOnline } = appModel.data;

      if (!isOnline || !useAutoIDWhenBackOnline) return;

      if (
        appModel.data.useWiFiDataConnection &&
        device.connectionType !== 'wifi'
      )
        return;

      this.occurrences.forEach(occurrence => {
        const humanSelected = [
          MachineInvolvement.HUMAN,
          MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED_LOW,
          MachineInvolvement.HUMAN_ACCEPTED_LESS_PREFERRED,
          MachineInvolvement.HUMAN_ACCEPTED_PREFERRED,
        ].includes(
          occurrence.data.taxon?.machineInvolvement ?? MachineInvolvement.NONE
        );

        if (
          humanSelected ||
          occurrence.isUploaded ||
          occurrence.isIdentifying ||
          !occurrence.canReIdentify()
        )
          return;

        occurrence.identify().catch(console.error);
      });
    };

    const listenToOnlineChange = () => device.isOnline;
    reaction(listenToOnlineChange, autoIdentifyIfCameOnline);
  }

  getSpecies() {
    if (!this.parent) throw new Error('Can only use fn with sub-samples.');
    return this.occurrences[0].getSpecies();
  }

  isIdentifying(): boolean {
    if (!this.parent) {
      const identifying = (s: Sample) => s.isIdentifying();
      return this.samples.some(identifying);
    }

    return this.occurrences.some(occurrence => occurrence.isIdentifying);
  }

  getPrettyName() {
    if (!this.parent || this.data.surveyId === pointSurveyConfig.id) return '';

    if (
      this.data.surveyId === beetleSurveyConfig.id ||
      this.data.surveyId === mothSurveyConfig.id
    ) {
      const byId = ({ cid }: Sample) => cid === this.cid;
      const index = this.parent.samples.findIndex(byId);

      return `Trap #${index + 1}`;
    }

    if (this.data.surveyId === soilSurveyConfig.id && this.parent) {
      return this.data.locationName;
    }

    const byId = ({ cid }: Sample) => cid === this.cid;
    const index = this.parent.samples.findIndex(byId);

    return `Quadrat #${index + 1}`;
  }

  cleanUp = () => {
    this.stopGPS();
    const stopGPS = (smp: Sample) => smp.stopGPS();
    this.samples.forEach(stopGPS);
  };

  getSurvey() {
    try {
      return super.getSurvey() as Survey;
    } catch (error) {
      console.error(`Survey config was missing ${this.data.surveyId}`);
      return {} as Survey;
    }
  }

  destroy = () => {
    this.cleanUp();
    return super.destroy();
  };

  async syncRemote(onError?: (error: unknown) => void) {
    if (this.isSynchronising || !this.requiresRemoteSync()) return true;

    const invalids = this.validateRemote();
    if (invalids) return false;

    if (!device.isOnline) return false;

    const isActivated = await userModel.checkActivation();
    if (!isActivated) return false;

    this.cleanUp();

    if (this.data.surveyId === soilSurveyConfig.id) {
      onError?.('Uploading of a Beta survey is not enabled yet.');
      return false;
    }

    try {
      if (!this.syncedAt) {
        await this.saveRemote();
        return true;
      }

      await this.updateRemote();
      return true;
    } catch (error) {
      onError?.(error);
      return false;
    }
  }

  async saveRemote() {
    // shortcut: mark uploads locally until real uploads resume.
    const { syncedAt } = this;
    this.syncedAt = this.updatedAt;

    try {
      await this.save();
    } catch (error) {
      this.syncedAt = syncedAt;
      throw error;
    }
  }

  isPersistent() {
    return true;
  }
}

export const useValidateCheck = (
  sample: Sample,
  title = 'Survey incomplete'
) => {
  const alert = useAlert();

  const showValidateCheck = () => {
    const invalids = sample.validateRemote();
    if (invalids) {
      alert({
        header: title,
        skipTranslation: true,
        message: <ModelValidationMessage {...invalids} />,
        buttons: [{ text: 'Got it', role: 'cancel' }],
      });
      return false;
    }
    return true;
  };

  return showValidateCheck;
};
