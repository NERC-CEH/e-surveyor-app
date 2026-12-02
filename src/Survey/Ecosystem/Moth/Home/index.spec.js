import { createElement } from 'react';
import { observable } from 'mobx';
import { renderToStaticMarkup } from 'react-dom/server';
import { Header, useAlert, useSample, useToast } from '@flumens';
import { NavContext } from '@ionic/react';
import appModel from 'models/app';
import samples from 'models/collections/samples';
import { useValidateCheck } from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import repeatedLocationsBlock from 'Survey/common/repeatedLocations';
import Controller from '.';
import Main from './Main';

jest.mock('./Main', () => jest.fn(() => null));
jest.mock('models/app', () => ({ data: {} }));
jest.mock('models/collections/samples', () =>
  Object.assign([], {
    byDate: (a, b) => new Date(b.data.date) - new Date(a.data.date),
  })
);
jest.mock('models/sample', () => ({ useValidateCheck: jest.fn() }));
jest.mock('models/user', () => ({ useUserStatusCheck: jest.fn() }));
jest.mock('common/helpers/useHeaderScroll', () => () => ({}));
jest.mock('Survey/common/Components/TrainingModeBanner', () => () => null);
jest.mock('Survey/common/Components/HeaderButton', () => () => null);
jest.mock(
  'Survey/common/Components/RepeatSurveyCard/LastVisitModal',
  () => () => null
);
jest.mock('react-router', () => ({
  useRouteMatch: () => ({ url: '/moth/sample' }),
}));
jest.mock('@flumens', () => ({
  Page: ({ children }) => children,
  Header: jest.fn(() => null),
  useAlert: jest.fn(),
  useSample: jest.fn(),
  useToast: jest.fn(),
  toISOTimezoneString: date => date.toISOString(),
}));

const navigate = jest.fn();
const errorToast = jest.fn();
const checkSampleStatus = jest.fn();
const checkUserStatus = jest.fn();
const alert = jest.fn();
let sample;

const renderHome = () => {
  renderToStaticMarkup(
    createElement(
      NavContext.Provider,
      { value: { navigate } },
      createElement(Controller)
    )
  );
};

const renderFinishButton = () => {
  renderHome();
  return Header.mock.calls.at(-1)[0].rightSlot;
};

beforeEach(() => {
  jest.clearAllMocks();
  samples.length = 0;
  sample = {
    cid: 'sample',
    data: {},
    metadata: {},
    getSurvey: () => ({ name: 'moth' }),
    isUploaded: false,
    isSynchronising: false,
    validateRemote: () => null,
    cleanUp: jest.fn(),
    save: jest.fn().mockResolvedValue(),
    syncRemote: jest.fn(async () => {
      sample.isUploaded = true;
      return true;
    }),
  };
  appModel.data['draftId:moth'] = 'sample';
  checkSampleStatus.mockReturnValue(true);
  checkUserStatus.mockResolvedValue(true);
  alert.mockImplementation(({ buttons }) => buttons[1].handler());
  useAlert.mockReturnValue(alert);
  useSample.mockReturnValue({ sample });
  useToast.mockReturnValue({ error: errorToast });
  useValidateCheck.mockReturnValue(checkSampleStatus);
  useUserStatusCheck.mockReturnValue(checkUserStatus);
});

describe('moth Finish uploads before the report', () => {
  it('waits for the confirmed upload before opening the report', async () => {
    // Given
    let completeUpload;
    let startUpload;
    const uploading = new Promise(resolve => {
      startUpload = resolve;
    });
    sample.syncRemote.mockImplementation(() => {
      startUpload();
      return new Promise(resolve => {
        completeUpload = resolve;
      });
    });
    const button = renderFinishButton();

    // When
    const finishing = button.props.onClick();
    await uploading;

    // Then
    expect(button.props.children).toBe('Finish');
    expect(alert).toHaveBeenCalledWith(
      expect.objectContaining({ header: 'Upload your survey?' })
    );
    expect(sample.save).toHaveBeenCalledTimes(1);
    expect(sample.syncRemote).toHaveBeenCalledWith(errorToast);
    expect(sample.metadata.saved).toBe(true);
    expect(sample.data.surveyEndTime).toEqual(expect.any(String));
    expect(navigate).not.toHaveBeenCalled();
    expect(appModel.data['draftId:moth']).toBe('');

    // When
    sample.isUploaded = true;
    completeUpload(true);
    await finishing;

    // Then
    expect(navigate).toHaveBeenCalledWith('/moth/sample/report');
    expect(appModel.data['draftId:moth']).toBe('');
  });

  it('does not save or prompt when the survey is invalid', async () => {
    // Given
    checkSampleStatus.mockReturnValue(false);
    const button = renderFinishButton();

    // When
    await button.props.onClick();

    // Then
    expect(alert).not.toHaveBeenCalled();
    expect(sample.save).not.toHaveBeenCalled();
    expect(sample.syncRemote).not.toHaveBeenCalled();
  });

  it('saves to pending without checking account status when choosing Not yet', async () => {
    // Given
    alert.mockImplementation(({ buttons }) => buttons[0].handler());
    const button = renderFinishButton();

    // When
    await button.props.onClick();

    // Then
    expect(alert.mock.lastCall[0].buttons[0].text).toBe('Not yet');
    expect(sample.metadata.saved).toBe(true);
    expect(sample.save).toHaveBeenCalledTimes(1);
    expect(checkUserStatus).not.toHaveBeenCalled();
    expect(sample.syncRemote).not.toHaveBeenCalled();
    expect(appModel.data['draftId:moth']).toBe('');
    expect(navigate).toHaveBeenCalledWith(
      '/home/surveys?segment=pending',
      'root'
    );
  });

  it('keeps the survey saved if the user cannot upload', async () => {
    // Given
    checkUserStatus.mockResolvedValue(false);
    const button = renderFinishButton();

    // When
    await button.props.onClick();

    // Then
    expect(sample.metadata.saved).toBe(true);
    expect(sample.save).toHaveBeenCalledTimes(1);
    expect(sample.syncRemote).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps a failed upload available to retry without opening the report', async () => {
    // Given
    sample.syncRemote.mockResolvedValue(false);
    const button = renderFinishButton();

    // When
    await button.props.onClick();
    const endTime = sample.data.surveyEndTime;

    // Then
    expect(navigate).not.toHaveBeenCalled();
    expect(appModel.data['draftId:moth']).toBe('');
    expect(renderFinishButton().props.children).toBe('Finish');

    // When
    sample.syncRemote.mockImplementation(async () => {
      sample.isUploaded = true;
      return true;
    });
    await renderFinishButton().props.onClick();

    // Then
    expect(sample.data.surveyEndTime).toBe(endTime);
    expect(navigate).toHaveBeenCalledWith('/moth/sample/report');
  });

  it('does not open a report if sync returns without marking the survey uploaded', async () => {
    // Given
    sample.syncRemote.mockResolvedValue(true);
    const button = renderFinishButton();

    // When
    await button.props.onClick();

    // Then
    expect(sample.metadata.saved).toBe(true);
    expect(sample.syncRemote).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('reports save errors without uploading or opening the report', async () => {
    // Given
    const error = new Error('Save failed');
    sample.save.mockRejectedValue(error);
    const button = renderFinishButton();

    // When
    await button.props.onClick();

    // Then
    expect(errorToast).toHaveBeenCalledWith(error);
    expect(sample.syncRemote).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('opens an uploaded report without uploading again', async () => {
    // Given
    sample.isUploaded = true;
    const button = renderFinishButton();

    // When
    await button.props.onClick();

    // Then
    expect(button.props.children).toBe('Report');
    expect(alert).not.toHaveBeenCalled();
    expect(sample.syncRemote).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/moth/sample/report');
  });

  it('hides Finish during upload', () => {
    // Given
    sample.isSynchronising = true;

    // When
    const button = renderFinishButton();

    // Then
    expect(button).toBeNull();
  });
});

const renderRepeatCard = () => {
  renderHome();
  return Main.mock.calls.at(-1)[0].repeatVisit?.props;
};

describe('moth repeat visits', () => {
  let lastVisit;
  const location = { latitude: 51.5, longitude: -0.1 };
  const createTrap = jest.fn(({ location: previousLocation }) => ({
    data: { location: previousLocation },
  }));

  beforeEach(() => {
    sample.cid = 'current';
    sample.data = { surveyId: 763, locationId: 'site' };
    sample.samples = observable.array([], { deep: false });
    sample.getSurvey = () => ({ smp: { create: createTrap } });
    lastVisit = {
      cid: 'last-visit',
      id: '12345',
      isUploaded: true,
      data: { ...sample.data, date: '2026-05-02' },
      metadata: { saved: true },
      samples: [{ data: { location } }, { data: {} }],
    };
    samples.push(lastVisit);
  });

  it('uses the most recent uploaded visit with a sample ID at the selected site', () => {
    // Given
    samples.push(
      { ...lastVisit, data: { ...lastVisit.data, date: '2026-05-01' } },
      {
        ...lastVisit,
        data: {
          ...lastVisit.data,
          date: '2026-05-03',
          locationId: 'other-site',
        },
      },
      {
        ...lastVisit,
        data: { ...lastVisit.data, date: '2026-05-03', surveyId: 999 },
      },
      {
        ...lastVisit,
        data: { ...lastVisit.data, date: '2026-05-03' },
        id: undefined,
        isUploaded: false,
      },
      {
        ...lastVisit,
        data: { ...lastVisit.data, date: '2026-05-04' },
        id: undefined,
      }
    );

    // When
    const card = renderRepeatCard();

    // Then
    expect(card.lastVisit).toBe(lastVisit);
  });

  it('saves the dismissal without changing traps or the previous visit', () => {
    // Given
    const card = renderRepeatCard();

    // When
    card.onNew();

    // Then
    expect(sample.metadata.repeatVisitChosen).toBe(true);
    expect(sample.metadata[repeatedLocationsBlock.id]).toBeUndefined();
    expect(sample.samples).toHaveLength(0);
    expect(sample.save).toHaveBeenCalledTimes(1);
    expect(lastVisit.metadata).toEqual({ saved: true });
    expect(renderRepeatCard()).toBeUndefined();
  });

  it('creates one fresh trap per previous trap, copying only the locations', () => {
    // Given
    const card = renderRepeatCard();

    // When
    card.onRepeat();

    // Then
    expect(createTrap.mock.calls).toEqual([
      [{ surveySample: sample, location }],
      [{ surveySample: sample, location: null }],
    ]);
    expect(sample.samples).toHaveLength(2);
    expect(sample.metadata[repeatedLocationsBlock.id]).toBe(lastVisit.id);
    expect(sample.metadata.repeatVisitChosen).toBe(true);
    expect(sample.save).toHaveBeenCalledTimes(1);
    expect(renderRepeatCard()).toBeUndefined();
  });

  it('does not offer to repeat over existing traps', () => {
    // Given
    sample.samples.push({ data: {} });

    // When
    const card = renderRepeatCard();

    // Then
    expect(card).toBeUndefined();
  });
});
