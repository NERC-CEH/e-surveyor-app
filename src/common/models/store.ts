import TaxaStore from '@flumens/models/dist/Stores/Indicia/Taxa';
import TaxonListsStore from '@flumens/models/dist/Stores/Indicia/TaxonLists';
import SQLiteDatabase from '@flumens/models/dist/Stores/SQLiteDatabase';
import Store from '@flumens/models/dist/Stores/SQLiteStore';
import { isPlatform } from '@ionic/react';

const web = !isPlatform('hybrid');

export const db = new SQLiteDatabase({
  name: process.env.APP_DATABASE_NAME || 'indicia',
  web,
  debug: web,
});
export const mainStore = new Store({ name: 'main', db });
export const samplesStore = new Store({ name: 'samples', db });
export const locationsStore = new Store({ name: 'locations', db });

const taxonListsStore = new TaxonListsStore({ db });
export const taxaStore = new TaxaStore({ db, taxonListsStore });

if (web) Object.assign(window, { db });
