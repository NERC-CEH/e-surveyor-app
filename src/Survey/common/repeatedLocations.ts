import type { TextInputConf } from '@flumens';

const repeatedLocationsBlock = {
  id: 'repeatedLocations',
  type: 'textInput',
  title: 'Repeated locations',
} as const satisfies TextInputConf;

export default repeatedLocationsBlock;
