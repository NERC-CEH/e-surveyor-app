import { bulbOutline, chatboxOutline } from 'ionicons/icons';
import { array, literal, number, object, string, unknown } from 'zod';
import {
  dateFormat,
  dateFormatISO,
  updateModelLocation,
  type SampleSubmission,
} from '@flumens';
import type {
  ChoiceInputConf,
  YesNoInputConf,
} from '@flumens/tailwind/dist/Survey';
import { IonIcon } from '@ionic/react';
import icon from 'common/images/moth-icon.svg';
import appModel from 'common/models/app';
import Sample from 'common/models/sample';
import Occurrence, { Taxon } from 'models/occurrence';
import {
  Survey,
  locationAttr,
  locationSchema,
  attachClassifierResults,
  occurrenceAbundanceAttr,
} from 'Survey/common/config';

export const noMothsCaughtBlock = {
  id: 'nothingCaught', // TODO: Set up a warehouse sample attribute for empty traps.
  type: 'yesNoInput',
  appearance: 'toggle',
  title: 'No moths caught',
  description:
    "An empty trap is still a result. Tick this so it's recorded as zero.",
  prefix: <IonIcon icon={icon} className="size-6" />,
} as const satisfies YesNoInputConf;

export const trapLightTypeAttr = {
  // shortcut: Stored locally until the warehouse attribute is configured.
  id: 'trapLightType',
  type: 'choiceInput',
  title: 'Light type',
  appearance: 'button',
  prefix: <IonIcon icon={bulbOutline} className="size-6" />,
  choices: [
    { title: 'MV light', dataName: 'mv' },
    { title: 'LED light', dataName: 'led' },
    { title: 'Actinic light', dataName: 'actinic' },
  ],
} as const satisfies ChoiceInputConf;

const commentAttr = {
  menuProps: { icon: chatboxOutline, skipValueTranslation: true },
  pageProps: {
    attrProps: {
      input: 'textarea',
      info: 'Please add any extra info about this record.',
    },
  },
};

// converts UTC time to local
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: 'numeric',
  minute: 'numeric',
});

const classifierID = 20098;

const trapAttrs = {
  date: {
    remote: { values: (date: string) => dateFormat.format(new Date(date)) },
  },
  location: locationAttr,
  comment: commentAttr,
};

const occurrenceConfig: NonNullable<Survey['occ']> = {
  attrs: {
    taxon: {
      remote: {
        id: 'taxa_taxon_list_id',
        values: (taxon: Taxon) => taxon.warehouseId,
      },
    },
  },

  verify: (attrs, occurrence: Occurrence) =>
    object({
      taxon: object({}, { error: 'Moth has not been identified.' }),
      photos: number().min(1, 'Please add at least one photo of the moth.'),
    }).safeParse({ ...attrs, photos: occurrence.media.length }).error,

  create({ taxon, photo }) {
    const occ = new Occurrence({
      data: {
        taxon,
        [occurrenceAbundanceAttr.id]: 1,
      },
    });

    if (photo) occ.media.push(photo);

    return occ;
  },

  modifySubmission(submission: SampleSubmission, occ: Occurrence) {
    return attachClassifierResults(submission, occ, classifierID);
  },
};

const survey: Survey = {
  id: 763,
  name: 'moth',
  label: 'Moth recording',
  baseURL: '/survey/ecosystem/moth',
  icon,

  attrs: {
    date: trapAttrs.date,
    surveyEndTime: {
      remote: {
        id: 1386,
        values: (date: string) => dateTimeFormat.format(new Date(date)),
      },
    },
  },

  smp: {
    attrs: trapAttrs,
    occ: occurrenceConfig,

    create({ location } = {}) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const trap = new Sample({
        data: {
          surveyId: survey.id,
          date: dateFormatISO.format(yesterday),
          enteredSrefSystem: 4326,
          location: location ? { ...location } : location,
        },
      });

      // Repeated traps keep the previous location, even if it was unset.
      if (location === undefined) {
        trap.startGPS(loc => updateModelLocation(trap, loc));
      }

      return trap;
    },

    verify: (attrs, trap) =>
      object({
        date: string({ error: 'Date is missing.' })
          .min(1, 'Date is missing.')
          .refine(
            date => !date || Number.isFinite(Date.parse(date)),
            'Enter a valid date.'
          ),
        location: locationSchema,
        catchRecorded: literal(true, {
          error: 'Add moth records or select “No moths caught”.',
        }),
      }).safeParse({
        ...attrs,
        catchRecorded:
          trap.occurrences.length > 0 || trap.metadata.nothingCaught,
      }).error,
  },

  verify: (attrs, sample) => {
    const { error } = object({
      locationId: string({ error: 'Site is missing.' }).min(
        1,
        'Site is missing.'
      ),
      date: string({ error: 'Date is missing.' }).min(1, 'Date is missing.'),
    }).safeParse(attrs);

    if (error) return error;

    return array(unknown())
      .min(1, 'Please add at least one trap.')
      .safeParse(sample.samples).error;
  },

  create() {
    return new Sample({
      data: {
        surveyId: survey.id,
        training: appModel.data.useTraining,
        date: dateFormatISO.format(new Date()),
      },
    });
  },
};

export default survey;

export const UNKNOWN_SPECIES: Taxon = {
  warehouseId: 538737,
  taxonGroupId: 260,
  tvk: '',
  scientificName: '',
  commonName: 'Unknown',
  preferredTaxaTaxonListId: 538737,
  foundInName: 'commonName',
  probability: 0,
};
