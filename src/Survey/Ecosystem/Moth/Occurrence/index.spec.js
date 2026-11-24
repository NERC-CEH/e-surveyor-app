import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { device, useLoader, useSample, useToast } from '@flumens';
import appModel from 'models/app';
import { useUserStatusCheck } from 'models/user';
import Controller from '.';
import Main from './Main';

jest.mock('./Main', () => jest.fn(() => null));
jest.mock('models/occurrence', () => jest.fn());
jest.mock('models/sample', () => jest.fn());
jest.mock('models/app', () => ({ data: {} }));
jest.mock('models/user', () => ({ useUserStatusCheck: jest.fn() }));
jest.mock('@flumens', () => ({
  Page: ({ children }) => children,
  Header: () => null,
  device: { isOnline: true, connectionType: 'wifi' },
  useLoader: jest.fn(),
  useSample: jest.fn(),
  useToast: jest.fn(),
}));

describe('Moth occurrence re-identification', () => {
  let occurrence;
  const checkUserStatus = jest.fn();
  const errorToast = jest.fn();
  const loader = { show: jest.fn(), hide: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    occurrence = {
      parent: { isUploaded: false },
      media: [{ data: { identified: true } }],
      canReIdentify: () => false,
      identify: jest.fn().mockResolvedValue(),
      isIdentifying: false,
    };
    device.isOnline = true;
    device.connectionType = 'wifi';
    appModel.data.useWiFiDataConnection = false;
    checkUserStatus.mockResolvedValue(true);
    useUserStatusCheck.mockReturnValue(checkUserStatus);
    useToast.mockReturnValue({ error: errorToast });
    useLoader.mockReturnValue(loader);
    useSample.mockReturnValue({ occurrence });
  });

  it('keeps the loader visible until re-identification completes', async () => {
    // Given
    let completeIdentification;
    occurrence.identify.mockReturnValue(
      new Promise(resolve => {
        completeIdentification = resolve;
      })
    );
    renderToStaticMarkup(createElement(Controller));

    // When
    const reidentification = Main.mock.calls[0][0].onReidentify();
    await Promise.resolve();

    // Then
    expect(occurrence.identify).toHaveBeenCalledTimes(1);
    expect(loader.show).toHaveBeenCalledWith('Please wait...');
    expect(loader.hide).not.toHaveBeenCalled();

    // When
    completeIdentification();
    await reidentification;

    // Then
    expect(loader.hide).toHaveBeenCalledTimes(1);
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('dismisses the loader and reports re-identification errors', async () => {
    // Given
    const error = new Error('Identification failed');
    occurrence.identify.mockRejectedValue(error);
    renderToStaticMarkup(createElement(Controller));

    // When
    await Main.mock.calls[0][0].onReidentify();

    // Then
    expect(loader.show).toHaveBeenCalledWith('Please wait...');
    expect(loader.hide).toHaveBeenCalledTimes(1);
    expect(errorToast).toHaveBeenCalledWith(error);
  });

  it('retries already identified photos without requiring a photo change', async () => {
    // Given
    renderToStaticMarkup(createElement(Controller));
    const { onReidentify, onPhotosChange } = Main.mock.calls[0][0];

    // When
    await onPhotosChange();
    await onReidentify();

    // Then
    expect(occurrence.identify).toHaveBeenCalledTimes(1);
  });

  it.each(['uploaded', 'empty', 'identifying', 'offline', 'wifiOnly'])(
    'does not identify when %s',
    async condition => {
      // Given

      if (condition === 'uploaded') {
        occurrence.parent.isUploaded = true;
      }

      if (condition === 'empty') {
        occurrence.media = [];
      }

      if (condition === 'identifying') {
        occurrence.isIdentifying = true;
      }

      if (condition === 'offline') {
        device.isOnline = false;
      }

      if (condition === 'wifiOnly') {
        appModel.data.useWiFiDataConnection = true;
        device.connectionType = 'cellular';
      }

      renderToStaticMarkup(createElement(Controller));

      // When
      await Main.mock.calls[0][0].onReidentify();

      // Then
      expect(occurrence.identify).not.toHaveBeenCalled();
    }
  );
});
