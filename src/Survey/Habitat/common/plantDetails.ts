import type { NumberInputConf, TextInputConf } from 'common/flumens';

export const countAttr = {
  id: 'occAttr:1268',
  type: 'numberInput',
  title: 'Abundance',
  appearance: 'counter',
  validation: { min: 0, max: 1000 },
} as const satisfies NumberInputConf;

export const coverAttr = {
  id: 'occAttr:1269',
  type: 'numberInput',
  title: 'Estimated cover (%)',
  appearance: 'counter',
  placeholder: '0',
  validation: { min: 0, max: 100 },
} as const satisfies NumberInputConf;

export const commentAttr = {
  id: 'comment',
  type: 'textInput',
  title: 'Comment',
  appearance: 'multiline',
  placeholder: 'Enter comment details',
} as const satisfies TextInputConf;
