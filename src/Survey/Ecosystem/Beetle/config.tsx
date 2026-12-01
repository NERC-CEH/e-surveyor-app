import type { ReactNode } from 'react';
import { clipboardOutline, locationOutline, timeOutline } from 'ionicons/icons';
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
import Occurrence from 'common/models/occurrence';
import Sample from 'common/models/sample';
import {
  Survey,
  dateAttr,
  locationAttr,
  locationSchema,
  occurrenceAbundanceAttr,
} from 'Survey/common/config';

type ExtendedOption = {
  value: string;
  label?: ReactNode;
  isPlaceholder?: boolean;
  commonName?: string;
  scientificName?: string;
};

const addLabels = (option: ExtendedOption) => {
  if (option.label || option.isPlaceholder) return option;

  if (option.commonName) {
    option.label = (
      <div className="flex flex-col">
        <div className="font-semibold">{option.commonName}</div>
        <div className="italic">{option.scientificName}</div>
      </div>
    );
    return option;
  }

  option.label = <i>{option.scientificName}</i>;
  return option;
};

// https://warehouse1.indicia.org.uk/index.php/taxon_list/edit/280?tab=taxa
export const beetleSpecies: ExtendedOption[] = [
  { label: 'This is not a beetle', value: '617322' },
  { label: 'Unknown beetle', value: '617383' },

  { isPlaceholder: true, value: '' },
  { isPlaceholder: true, value: 'Species' },
  {
    commonName: 'Common Shoulderblade',
    scientificName: 'Abax parallelepipedus',
    value: '617294',
  },
  {
    commonName: 'Sunshiners and moonshiners',
    scientificName: 'Amara',
    value: '617295',
  },
  {
    commonName: 'Copper club-back',
    scientificName: 'Anchomenus dorsalis',
    value: '617296',
  },
  {
    scientificName: 'Badister bullatus',
    value: '617297',
  },
  {
    commonName: 'Pin-palps',
    scientificName: 'Bembidion',
    value: '617298',
  },
  {
    commonName: 'Bombardier beetle',
    scientificName: 'Brachinus crepitans',
    value: '617299',
  },
  {
    scientificName: 'Bradycellus',
    value: '617300',
  },
  {
    commonName: 'Sawfoot ground beetle',
    scientificName: 'Calathus fuscipes',
    value: '617301',
  },
  {
    commonName: 'Saddled sawfoot ground beetle',
    scientificName: 'Calathus melanocephalus/cinctus',
    value: '617302',
  },
  {
    commonName: 'Violet ground beetle',
    scientificName: 'Carabus violaceus',
    value: '617420',
  },
  {
    scientificName: 'Carabus',
    value: '617303',
  },
  {
    scientificName: 'Carbidae (smaller than 5mm)',
    value: '617304',
  },
  {
    commonName: 'Copper seed eater',
    scientificName: 'Harpalus affinis',
    value: '617305',
  },
  {
    commonName: 'Strawberry seed beetle',
    scientificName: 'Harpalus rufipes',
    value: '617306',
  },
  {
    commonName: 'Seed-eater',
    scientificName: 'Harpalus tardus',
    value: '617307',
  },
  {
    commonName: 'Plate jaw',
    scientificName: 'Leistus ferrugineus',
    value: '617308',
  },
  {
    commonName: 'Plate jaw',
    scientificName: 'Leistus fulvibarbis',
    value: '617309',
  },
  {
    commonName: 'Prussian plate-jaw',
    scientificName: 'Leistus spinibarbis',
    value: '617310',
  },
  {
    commonName: 'Hair-trap ground beetle',
    scientificName: 'Loricera pilicornis',
    value: '617311',
  },
  {
    commonName: 'Heartshield ground beetle',
    scientificName: 'Nebria brevicollis/salina',
    value: '617312',
  },
  {
    commonName: 'Big-eyed beetle',
    scientificName: 'Notiophilus',
    value: '617313',
  },
  {
    scientificName: 'Ophonus',
    value: '617314',
  },
  {
    commonName: 'Copper greenclock',
    scientificName: 'Poecilus cupreus/versicolor',
    value: '617315',
  },
  {
    commonName: 'Common blackclock',
    scientificName: 'Pterostichus madidus',
    value: '617316',
  },
  {
    commonName: 'Rainbeetle blackclock',
    scientificName: 'Pterostichus melanarius',
    value: '617317',
  },
  {
    commonName: 'Great Blackclock',
    scientificName: 'Pterostichus niger',
    value: '617318',
  },
  {
    scientificName: 'Pterostichus nigrita',
    value: '617319',
  },
  {
    scientificName: 'Pterostichus strenuus',
    value: '617320',
  },
  {
    scientificName: 'Pterostichus vernalis',
    value: '617321',
  },
  {
    commonName: 'Longjaw ground beetle',
    scientificName: 'Stomis pumicatus',
    value: '617419',
  },
  {
    commonName: 'Sienna flat beetle',
    scientificName: 'Trechus quadristriatus',
    value: '617418',
  },
].map(addLabels);

export const noBeetlesCaughtBlock = {
  id: 'nothingCaught',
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

export const trapCommentAttr = {
  id: 'comment',
  type: 'textInput',
  title: 'Notes',
  appearance: 'multiline',
} as const satisfies TextInputConf;

export const occurrenceCommentAttr = {
  id: 'comment',
  type: 'textInput',
  title: 'Comment',
  appearance: 'multiline',
  prefix: <IonIcon src={clipboardOutline} className="size-6" />,
} as const satisfies TextInputConf;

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
      attrs: {},

      verify: attrs =>
        object({
          taxon: z
            .object({})
            .nullable()
            .refine(val => val !== null, {
              message: 'Beetle has not been identified',
            }),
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
