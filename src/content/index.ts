import browser from 'webextension-polyfill';
import { findModelByHost, findPersonModels } from '../sites';
import { initSourceSubject } from '../source/subject';
import { chooseSubjectCandidate } from '../source/subjectCandidates';
import type { ChooseSubjectCandidateMessage } from '../interface/messages';
import type { RuntimeNotifyPayload } from '../runtime/capabilities';
import { logMessage } from '../utils/log';
import { initChara } from './character';
import { initPerson } from './person';
import { contentRuntimeAdapter } from './runtimeAdapter';
import type { BrowserStorageState } from '../runtime/browserConfig';
import {
  setExportButtonsVisible,
  setPreferFloatingControls,
} from '../sites/core/controls';

const init = async function () {
  const modelArr = findModelByHost(window.location.hostname);
  const personModels = findPersonModels(window.location.hostname, window.location.href);
  if (modelArr.length || personModels.length) {
    const applyExportConfig = (config: BrowserStorageState['config']) =>
      setExportButtonsVisible(config?.showExportButtons === true);
    let configChanged = false;
    browser.storage.onChanged.addListener(({ config }, area) => {
      if (area !== 'local' || !config) return;
      configChanged = true;
      applyExportConfig(config.newValue as BrowserStorageState['config']);
    });
    try {
      const { config }: BrowserStorageState = await browser.storage.local.get('config');
      if (!configChanged) applyExportConfig(config);
      setPreferFloatingControls(config?.useFloatingControls === true);
    } catch (error) {
      console.error(error);
    }
  }
  if (modelArr && modelArr.length) {
    modelArr.forEach((model) => {
      initSourceSubject(model, contentRuntimeAdapter);
      initChara(model);
    });
  }
  personModels.forEach(
    (model) => {
      initPerson(model);
    }
  );
};
void init();

browser.runtime.onMessage.addListener(
  (message: ChooseSubjectCandidateMessage | RuntimeNotifyPayload) =>
    'action' in message
      ? chooseSubjectCandidate(message.payload)
      : logMessage(message)
);
