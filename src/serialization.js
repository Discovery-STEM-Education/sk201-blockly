/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from 'blockly';

const storageKey = 'mainWorkspace';

/**
 * Saves the state of the workspace to browser's local storage.
 * @param {Blockly.Workspace} workspace Blockly workspace to save.
 */
export const save = function (workspace) {
  try {
    const data = Blockly.serialization.workspaces.save(workspace);
    window.localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn('Could not save the Blockly workspace locally.', error);
    return false;
  }
};

/**
 * Loads saved state from local storage into the given workspace.
 * @param {Blockly.Workspace} workspace Blockly workspace to load into.
 */
export const load = function (workspace) {
  try {
    const data = window.localStorage.getItem(storageKey);
    if (!data) return false;

    // Restore event handling even when a saved workspace cannot be loaded.
    Blockly.Events.disable();
    try {
      Blockly.serialization.workspaces.load(JSON.parse(data), workspace, false);
    } finally {
      Blockly.Events.enable();
    }
    return true;
  } catch (error) {
    console.warn('Could not restore the Blockly workspace.', error);
    return false;
  }
};
