import { Route } from 'react-router-dom';
import { AttrPage, withSample } from '@flumens';
import Locations from 'Components/Locations';
import ModelLocationMap from 'Survey/common/Components/ModelLocationMap';
import StartNewSurvey from 'Survey/common/Components/StartNewSurvey';
import TaxonSearch from 'Survey/common/Components/TaxonSearch';
import Report from '../Report';
import Occurrence from '../common/PlantOccurrence';
import Home from './Home';
import Quadrat from './Quadrat';
import Quadrats from './Quadrats';
import survey from './config';

const { baseURL } = survey;

const { AttrPageFromRoute } = AttrPage;

const routes = [
  [`${baseURL}`, StartNewSurvey.with(survey)],
  [`${baseURL}/:smpId`, Home],
  [`${baseURL}/:smpId/:attr`, withSample(AttrPageFromRoute)],
  [`${baseURL}/:smpId/location`, Locations],
  [`${baseURL}/:smpId/quadrats`, Quadrats],
  [`${baseURL}/:smpId/quadrats/:attr`, withSample(AttrPageFromRoute)],
  [`${baseURL}/:smpId/quadrats/map`, ModelLocationMap.SampleFromRoute],
  [`${baseURL}/:smpId/quadrats/quadrat/:subSmpId`, Quadrat],
  [
    `${baseURL}/:smpId/quadrats/quadrat/:subSmpId/map`,
    ModelLocationMap.SampleFromRoute,
  ],
  [`${baseURL}/:smpId/quadrats/quadrat/:subSmpId/taxon`, TaxonSearch],
  [`${baseURL}/:smpId/quadrats/quadrat/:subSmpId/species/:occId`, Occurrence],
  [
    `${baseURL}/:smpId/quadrats/quadrat/:subSmpId/species/:occId/taxon`,
    TaxonSearch,
  ],
  [`${baseURL}/:smpId/report`, Report],
].map(([route, component]) => (
  <Route key={route} exact path={route} component={component} />
));

export default routes;
