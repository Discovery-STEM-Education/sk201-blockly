import assert from 'node:assert/strict';
import {test} from 'node:test';
import {setupEditor} from '../src/editor.js';

function createEditor(t, answers, {cancelSave = false, failSave = false} = {}) {
  const elements = new Map();
  const values = new Map([['sk201-python-source', 'print("original")']]);
  const saved = [];
  const getElementById = (id) => {
    if (!elements.has(id)) {
      elements.set(id, Object.assign(new EventTarget(), {
        value: '',
        textContent: '',
        classList: {toggle() {}},
        setAttribute() {},
        focus() {},
      }));
    }
    return elements.get(id);
  };
  const prompts = [];
  const setGlobal = (name, value) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable: true, writable: true});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  };
  setGlobal('document', {getElementById});
  setGlobal('localStorage', {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  });
  setGlobal('window', {
    confirm(message) {
      prompts.push(message);
      assert.ok(answers.length, 'Unexpected confirmation');
      return answers.shift();
    },
    async showSaveFilePicker() {
      if (cancelSave) throw Object.assign(new Error('Cancelled'), {name: 'AbortError'});
      if (failSave) throw new Error('Disk unavailable');
      return {async createWritable() {
        return {async write(content) { saved.push(content); }, async close() {}};
      }};
    },
  });
  const editor = setupEditor(() => {}, () => 'def main():\n    print("blocks")\n\nmain()#program entry');
  return {
    editor, saved, prompts, values,
    status: () => getElementById('downloadStatus').textContent,
    async clickPython() {
      getElementById('pythonMode').dispatchEvent(new Event('click'));
      await new Promise(resolve => setImmediate(resolve));
    },
  };
}

test('declining copy opens existing Python without a save prompt', async (t) => {
  const ui = createEditor(t, [false]);
  await ui.clickPython();
  assert.equal(ui.editor.getMode(), 'python');
  assert.equal(ui.editor.getSource(), 'print("original")');
  assert.equal(ui.prompts.length, 1);
  await ui.clickPython();
  assert.equal(ui.prompts.length, 1);
});

test('copying saves the previous Python before replacing and persisting it', async (t) => {
  const ui = createEditor(t, [true, true]);
  await ui.clickPython();
  assert.match(ui.saved[0], /print\("original"\)/);
  assert.ok(!ui.saved[0].includes('blocks'));
  assert.equal(ui.editor.getMode(), 'python');
  assert.match(ui.editor.getSource(), /print\("blocks"\)/);
  assert.equal(ui.values.get('sk201-python-source'), ui.editor.getSource());
});

test('copying can proceed without exporting the previous Python', async (t) => {
  const ui = createEditor(t, [true, false]);
  await ui.clickPython();
  assert.equal(ui.saved.length, 0);
  assert.equal(ui.editor.getMode(), 'python');
  assert.match(ui.editor.getSource(), /print\("blocks"\)/);
});

for (const options of [{cancelSave: true}, {failSave: true}]) {
  test(`unsuccessful saving preserves existing Python (${Object.keys(options)[0]})`, async (t) => {
    const ui = createEditor(t, [true, true], options);
    await ui.clickPython();
    assert.equal(ui.editor.getMode(), 'blocks');
    assert.equal(ui.editor.getSource(), 'print("original")');
    assert.ok(ui.status().length > 0);
  });
}

test('opening a Python file directly bypasses the copy prompts', (t) => {
  const ui = createEditor(t, []);
  ui.editor.setSource('print("imported file")');
  ui.editor.setMode('python');
  assert.equal(ui.editor.getSource(), 'print("imported file")');
  assert.equal(ui.prompts.length, 0);
});
