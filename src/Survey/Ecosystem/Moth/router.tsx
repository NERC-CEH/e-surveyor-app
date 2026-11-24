import { Route } from 'react-router-dom';
import { AttrPage, withSample } from '@flumens';
import Locations from 'Components/Locations';
import ModelLocationMap from 'Survey/common/Components/ModelLocationMap';
import StartNewSurvey from 'Survey/common/Components/StartNewSurvey';
import Home from './Home';
import Occurrence from './Occurrence';
import Report from './Report';
import TaxonSearch from './TaxonSearch';
import Trap from './Trap';
import Videos from './Videos';
import survey from './config';

const { AttrPageFromRoute } = AttrPage;
export const { baseURL } = survey;

const routes = [
  [baseURL, StartNewSurvey.with(survey)],
  [`${baseURL}/:smpId`, Home],
  [`${baseURL}/:smpId/location`, Locations],
  [`${baseURL}/:smpId/report`, Report],
  [`${baseURL}/:smpId/trap/:subSmpId`, Trap],
  [`${baseURL}/:smpId/trap/:subSmpId/:attr`, withSample(AttrPageFromRoute)],
  [`${baseURL}/:smpId/trap/:subSmpId/taxon`, TaxonSearch],
  [
    `${baseURL}/:smpId/trap/:subSmpId/location`,
    ModelLocationMap.SampleFromRoute,
  ],
  [`${baseURL}/:smpId/trap/:subSmpId/occurrence/:occId`, Occurrence],
  [`${baseURL}/:smpId/trap/:subSmpId/occurrence/:occId/species`, TaxonSearch],
  // Ionic uses the last match, so this must follow the :smpId route.
  [`${baseURL}/videos`, Videos],
] as const;

export default routes.map(([route, component]) => (
  <Route key={route} exact path={route} component={component} />
));
