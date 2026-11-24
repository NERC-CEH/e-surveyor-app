import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Header, useSample, useToast } from '@flumens';
import { NavContext } from '@ionic/react';
import appModel from 'models/app';
import { useValidateCheck } from 'models/sample';
import { useUserStatusCheck } from 'models/user';
import useUploadSurveyConfirmation from 'Survey/common/useUploadSurveyConfirmation';
import Controller from '.';

jest.mock('./Main', () => () => null);
jest.mock('../config', () => ({ name: 'moth' }));
jest.mock('models/app', () => ({ data: {} }));
jest.mock('models/sample', () => ({ useValidateCheck: jest.fn() }));
jest.mock('models/user', () => ({ useUserStatusCheck: jest.fn() }));
jest.mock('common/helpers/useHeaderScroll', () => () => ({}));
jest.mock('Survey/common/Components/TrainingModeBanner', () => () => null);
jest.mock('Survey/common/Components/HeaderButton', () => () => null);
jest.mock('Survey/common/useUploadSurveyConfirmation', () => jest.fn());
jest.mock('react-router', () => ({
  useRouteMatch: () => ({ url: '/moth/sample' }),
}));
jest.mock('@flumens', () => ({
  Page: ({ children }) => children,
  Header: jest.fn(() => null),
  useSample: jest.fn(),
  useToast: jest.fn(),
  toISOTimezoneString: date => date.toISOString(),
}));

const navigate = jest.fn();
const errorToast = jest.fn();
const checkSampleStatus = jest.fn();
const checkUserStatus = jest.fn();
const confirmUpload = jest.fn();
let sample;

const renderFinishButton = () => {
  renderToStaticMarkup(
    createElement(
      NavContext.Provider,
      { value: { navigate } },
      createElement(Controller)
    )
  );
  return Header.mock.calls.at(-1)[0].rightSlot;
};

describe('moth Finish uploads before the report', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sample = {
      data: {},
      metadata: {},
      isUploaded: false,
      isSynchronising: false,
      validateRemote: () => null,
      cleanUp: jest.fn(),
      save: jest.fn().mockResolvedValue(),
      syncRemote: jest.fn().mockResolvedValue(true),
    };
    appModel.data['draftId:moth'] = 'sample';
    checkSampleStatus.mockReturnValue(true);
    checkUserStatus.mockResolvedValue(true);
    confirmUpload.mockResolvedValue(true);
    useSample.mockReturnValue({ sample });
    useToast.mockReturnValue({ error: errorToast });
    useValidateCheck.mockReturnValue(checkSampleStatus);
    useUserStatusCheck.mockReturnValue(checkUserStatus);
    useUploadSurveyConfirmation.mockReturnValue(confirmUpload);
  });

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
    expect(confirmUpload).toHaveBeenCalledTimes(1);
    expect(sample.save).toHaveBeenCalledTimes(1);
    expect(sample.syncRemote).toHaveBeenCalledWith(errorToast);
    expect(sample.metadata.saved).toBe(true);
    expect(sample.data.surveyEndTime).toEqual(expect.any(String));
    expect(navigate).not.toHaveBeenCalled();
    expect(appModel.data['draftId:moth']).toBe('sample');

    // When
    completeUpload(true);
    await finishing;

    // Then
    expect(navigate).toHaveBeenCalledWith('/moth/sample/report');
    expect(appModel.data['draftId:moth']).toBe('');
  });

  it.each(['invalid', 'offline or unauthenticated', 'cancelled'])(
    'does not save or upload when %s',
    async condition => {
      // Given

      if (condition === 'invalid') {
        checkSampleStatus.mockReturnValue(false);
      }

      if (condition === 'offline or unauthenticated') {
        checkUserStatus.mockResolvedValue(false);
      }

      if (condition === 'cancelled') {
        confirmUpload.mockResolvedValue(false);
      }

      const button = renderFinishButton();

      // When
      await button.props.onClick();

      // Then
      expect(sample.save).not.toHaveBeenCalled();
      expect(sample.syncRemote).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(appModel.data['draftId:moth']).toBe('sample');
    }
  );

  it('keeps a failed upload available to retry without opening the report', async () => {
    // Given
    sample.syncRemote.mockResolvedValue(false);
    const button = renderFinishButton();

    // When
    await button.props.onClick();
    const endTime = sample.data.surveyEndTime;

    // Then
    expect(navigate).not.toHaveBeenCalled();
    expect(appModel.data['draftId:moth']).toBe('sample');
    expect(renderFinishButton().props.children).toBe('Finish');

    // When
    sample.syncRemote.mockResolvedValue(true);
    await renderFinishButton().props.onClick();

    // Then
    expect(sample.data.surveyEndTime).toBe(endTime);
    expect(navigate).toHaveBeenCalledWith('/moth/sample/report');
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
    expect(confirmUpload).not.toHaveBeenCalled();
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
