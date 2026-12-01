import { Route } from 'react-router-dom';
import { AttrPage, withSample } from '@flumens';
import Locations from 'Components/Locations';
import ModelLocationMap from 'Survey/common/Components/ModelLocationMap';
import StartNewSurvey from 'Survey/common/Components/StartNewSurvey';
import EditSpecies from './EditSpecies';
import Home from './Home';
import Occurrence from './Occurrence';
import Trap from './Trap';
import survey from './config';

const { baseURL } = survey;

const { AttrPageFromRoute } = AttrPage;

const routes = [
  [baseURL, StartNewSurvey.with(survey)],
  [`${baseURL}/:smpId`, Home],
  [`${baseURL}/:smpId/location`, Locations],
  [`${baseURL}/:smpId/trap/:subSmpId`, Trap],
  [`${baseURL}/:smpId/trap/:subSmpId/map`, ModelLocationMap.SampleFromRoute],
  [`${baseURL}/:smpId/trap/:subSmpId/:attr`, withSample(AttrPageFromRoute)],
  [`${baseURL}/:smpId/trap/:subSmpId/occurrence/:occId`, Occurrence],
  [`${baseURL}/:smpId/trap/:subSmpId/occurrence/:occId/species`, EditSpecies],
  [
    `${baseURL}/:smpId/trap/:subSmpId/occurrence/:occId/:attr`,
    withSample(AttrPageFromRoute),
  ],
  // [`${baseURL}/:smpId/report`, Report],
] as const;

export default routes.map(([route, component]) => (
  <Route key={route} exact path={route} component={component} />
));
