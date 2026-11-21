import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import {load, save} from '../src/serialization.js';

test('workspace persistence survives bad data and unavailable storage', (t) => {
  t.mock.method(console, 'warn', () => {});
  const data = new Map();
  const previousWindow = globalThis.window;
  globalThis.window = {localStorage: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }};
  const workspace = new Blockly.Workspace();
  try {
    workspace.newBlock('math_number').setFieldValue(42, 'NUM');
    assert.equal(save(workspace), true);
    workspace.clear();
    assert.equal(load(workspace), true);
    assert.equal(workspace.getAllBlocks()[0].getFieldValue('NUM'), 42);

    data.set('mainWorkspace', '{invalid JSON');
    assert.equal(load(workspace), false);
    assert.equal(Blockly.Events.isEnabled(), true);

    // Preserve callers' event-disable nesting as well as the normal enabled state.
    Blockly.Events.disable();
    try {
      assert.equal(load(workspace), false);
      assert.equal(Blockly.Events.isEnabled(), false);
    } finally {
      Blockly.Events.enable();
    }

    Object.defineProperty(globalThis.window, 'localStorage', {
      get() { throw new Error('Storage blocked'); },
    });
    assert.equal(save(workspace), false);
    assert.equal(load(workspace), false);
    assert.equal(Blockly.Events.isEnabled(), true);
  } finally {
    workspace.dispose();
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
