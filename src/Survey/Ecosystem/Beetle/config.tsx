import {
  alertCircleOutline,
  clipboardOutline,
  locationOutline,
  partlySunnyOutline,
  resizeOutline,
  timeOutline,
} from 'ionicons/icons';
import { object, z } from 'zod';
import { updateModelLocation } from '@flumens';
import {
  ChoiceInputConf,
  NumberInputConf,
  TextInputConf,
  YesNoInputConf,
} from '@flumens/tailwind/dist/Survey';
import { IonIcon } from '@ionic/react';
import icon from 'common/images/beetle.svg';
import appModel from 'common/models/app';
import Occurrence, { type Taxon } from 'common/models/occurrence';
import Sample from 'common/models/sample';
import {
  Survey,
  dateAttr,
  locationAttr,
  locationSchema,
  occurrenceAbundanceAttr,
} from 'Survey/common/config';

// The warehouse checklist report excludes these recording choices.
export const NOT_A_BEETLE = {
  warehouseId: 617322,
  scientificName: 'This is not a beetle',
};

export const UNKNOWN_BEETLE = {
  warehouseId: 617383,
  scientificName: 'Unknown beetle',
};

export const noBeetlesCaughtBlock = {
  id: 'nothingCaught', // TODO: Set up a warehouse sample attribute for empty traps.
  type: 'yesNoInput',
  appearance: 'toggle',
  title: 'No beetles caught',
  description:
    "An empty trap is still a result. Tick this so it's recorded as zero.",
  prefix: <IonIcon icon={icon} className="size-6" />,
} as const satisfies YesNoInputConf;

export const trapDaysAttr = {
  id: 'smpAttr:1778',
  type: 'numberInput',
  title: 'Trapping period',
  appearance: 'counter',
  prefix: <IonIcon src={timeOutline} className="size-6" />,
  suffix: 'day(s)',
  step: 1,
  validation: { min: 1 },
} as const satisfies NumberInputConf;

const edgeMarginValue = '21784';
export const trapMarginAttr = {
  id: 'smpAttr:1786',
  type: 'choiceInput',
  title: 'Position',
  appearance: 'button',
  prefix: <IonIcon icon={locationOutline} className="size-6" />,
  choices: [
    { title: 'Edge', dataName: edgeMarginValue },
    { title: '5 meters in', dataName: '21785' },
    { title: 'Centre', dataName: '21786' },
  ],
} as const satisfies ChoiceInputConf;

const notRecorded = { title: 'Not recorded', dataName: 'not-recorded' };

export const trapDisturbanceAttr = {
  id: 'trapDisturbance', // TODO: Set up a warehouse sample attribute and choice terms.
  type: 'choiceInput',
  title: 'Trap disturbed?',
  appearance: 'button',
  placeholder: notRecorded.title,
  description:
    'Disturbed traps are kept, but flagged so they don’t skew the results.',
  prefix: <IonIcon icon={alertCircleOutline} className="size-6" />,
  choices: [
    notRecorded,
    { title: 'No', dataName: 'no' },
    { title: 'Flooded', dataName: 'flooded' },
    { title: 'Dug up or damaged', dataName: 'damaged' },
    { title: 'Trampled', dataName: 'trampled' },
    { title: 'Other', dataName: 'other' },
  ],
} as const satisfies ChoiceInputConf;

export const trapWeatherAttr = {
  id: 'trapWeather', // TODO: Set up a warehouse sample attribute and choice terms.
  type: 'choiceInput',
  title: 'Weather (optional)',
  appearance: 'button',
  placeholder: notRecorded.title,
  description: 'Weather is for the time the trap was out.',
  prefix: <IonIcon icon={partlySunnyOutline} className="size-6" />,
  choices: [
    notRecorded,
    { title: 'Dry', dataName: 'dry' },
    { title: 'Mostly dry', dataName: 'mostly-dry' },
    { title: 'Some rain', dataName: 'some-rain' },
    { title: 'Heavy rain', dataName: 'heavy-rain' },
    { title: 'Frost', dataName: 'frost' },
    { title: 'Hot', dataName: 'hot' },
  ],
} as const satisfies ChoiceInputConf;

export const trapCommentAttr = {
  id: 'comment',
  type: 'textInput',
  title: 'Notes',
  appearance: 'multiline',
} as const satisfies TextInputConf;

export const beetleSizeAttr = {
  id: 'beetleSize', // TODO: Set up a warehouse occurrence attribute and choice terms.
  type: 'choiceInput',
  title: 'Beetle size',
  appearance: 'button',
  prefix: <IonIcon icon={icon} className="size-6" />,
  choices: [
    { title: 'Small (<5 mm)', dataName: 'small' },
    { title: 'Medium (5–10 mm)', dataName: 'medium' },
    { title: 'Large (>10 mm)', dataName: 'large' },
  ],
} as const satisfies ChoiceInputConf;

export const beetleMeasuredLengthAttr = {
  id: 'beetleMeasuredLength', // TODO: Set up a warehouse occurrence attribute in mm.
  type: 'numberInput',
  title: 'Measured length (optional)',
  prefix: <IonIcon icon={resizeOutline} className="size-6" />,
  placeholder: 'mm',
} as const satisfies NumberInputConf;

export const occurrenceCommentAttr = {
  id: 'comment',
  type: 'textInput',
  title: 'Comment',
  appearance: 'multiline',
  prefix: <IonIcon src={clipboardOutline} className="size-6" />,
} as const satisfies TextInputConf;

const missingBeetleSpecies = 'Select a species for this beetle.';

const beetleSiteSchema = z.object({
  locationId: z
    .string({ error: 'Site is missing.' })
    .min(1, 'Site is missing.'),
});

const survey: Survey = {
  id: 727,
  name: 'beetle',
  label: 'Beetle trap',
  baseURL: '/survey/ecosystem/beetle',
  icon,

  attrs: {
    date: dateAttr,
  },

  smp: {
    attrs: {
      date: dateAttr,
      location: locationAttr,
    },

    create({ photo, location }) {
      const sample = new Sample({
        data: {
          surveyId: survey.id,
          sampleMethodId: 24, // Pitfall trap
          enteredSrefSystem: 4326,
          [trapMarginAttr.id]: edgeMarginValue,
          location: location ? { ...location } : location,
        },
      });

      if (photo) {
        sample.media.push(photo);
      }

      // Repeated traps keep their saved location until manually changed.
      if (location === undefined) {
        sample.startGPS(loc => updateModelLocation(sample, loc));
      }

      return sample;
    },

    verify: (attrs, trap) =>
      object({
        location: locationSchema,
        [dateAttr.id]: z
          .string({ error: 'Date put out is missing.' })
          .refine(
            date => Number.isFinite(Date.parse(date)),
            'Enter a valid date put out.'
          ),
        [trapDaysAttr.id]: z
          .int({ error: 'Enter the trapping period in whole days.' })
          .min(1, 'Trapping period must be at least one day.'),
        catchRecorded: z.literal(true, {
          error: 'Add beetle records or select “No beetles caught”.',
        }),
      }).safeParse({
        ...attrs,
        catchRecorded:
          trap.occurrences.length > 0 || trap.metadata.nothingCaught,
      }).error,

    occ: {
      attrs: {
        taxon: {
          remote: {
            id: 'taxa_taxon_list_id',
            values: (taxon: Taxon) => taxon.warehouseId,
          },
        },
      },

      verify: attrs =>
        object({
          taxon: z.object(
            {
              warehouseId: z
                .int({ error: missingBeetleSpecies })
                .positive(missingBeetleSpecies),
            },
            { error: missingBeetleSpecies }
          ),
        }).safeParse(attrs).error,

      create({ photo }) {
        const occ = new Occurrence({
          data: {
            taxon: undefined,
            [occurrenceAbundanceAttr.id]: 1,
          },
        });

        if (photo) {
          occ.media.push(photo);
        }

        return occ;
      },
    },
  },

  create() {
    return new Sample({
      data: {
        surveyId: survey.id,
        sampleMethodId: 2424, // Parent sample
        training: appModel.data.useTraining,
        [dateAttr.id]: new Date().toISOString(),
      },
    });
  },

  verify(attrs, sample) {
    try {
      z.boolean()
        .refine(val => !val, {
          message: 'Some photos are still being identified.',
        })
        .parse(sample.isIdentifying());

      z.array(z.unknown())
        .min(1, 'Please add at least one trap.')
        .parse(sample.samples);

      beetleSiteSchema.parse(attrs);
    } catch (attrError) {
      if (attrError instanceof z.ZodError) return attrError;
      throw attrError;
    }

    return null;
  },
};

export default survey;
