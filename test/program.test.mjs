import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import {pythonGenerator} from 'blockly/python';
import {mainBlocks, MAIN_BLOCK} from '../src/blocks/main.js';
import {forBlock} from '../src/generators/python.js';
import {generateProgram, prepareProgram, PROGRAM_ENTRY, wrapProgram} from '../src/program.js';
import {normalizeProgramName} from '../src/program-name.js';

Blockly.common.defineBlocks(mainBlocks);
Object.assign(pythonGenerator.forBlock, forBlock);

test('Python preparation preserves main and appends one robot entry point', () => {
  const source = 'def main():\r\n    print("hello")\r\n\r\nmain() # old entry';
  const prepared = prepareProgram(source);
  assert.equal(prepared, `def main():\n    print("hello")\n\n${PROGRAM_ENTRY}`);
  assert.equal(prepareProgram(prepared), prepared);
  assert.match(wrapProgram('# comment only'), /    pass\n/);
});

test('only Main and function roots contribute executable blocks', () => {
  const workspace = new Blockly.Workspace();
  const originalFinish = pythonGenerator.finish;
  const originalBlockToCode = pythonGenerator.blockToCode;
  try {
    const main = workspace.newBlock(MAIN_BLOCK);
    const print = workspace.newBlock('text_print');
    const text = workspace.newBlock('text');
    text.setFieldValue('inside Main', 'TEXT');
    print.getInput('TEXT').connection.connect(text.outputConnection);
    main.getInput('BODY').connection.connect(print.previousConnection);
    const loose = workspace.newBlock('text_print');
    const looseText = workspace.newBlock('text');
    looseText.setFieldValue('loose block', 'TEXT');
    loose.getInput('TEXT').connection.connect(looseText.outputConnection);
    const code = generateProgram(pythonGenerator, workspace);
    assert.match(code, /def main\(\):\n    print\('inside Main'\)/);
    assert.ok(!code.includes('loose block'));
    assert.ok(code.endsWith(PROGRAM_ENTRY));
    assert.equal(pythonGenerator.finish, originalFinish);
    assert.equal(pythonGenerator.blockToCode, originalBlockToCode);
  } finally {
    workspace.dispose();
  }
});

test('program names remove Python extensions and reject path characters', () => {
  assert.equal(normalizeProgramName(' My Robot.py.py '), 'My Robot');
  for (const name of ['', 'bad/name', 'bad\\name', 'bad\0name']) {
    assert.throws(() => normalizeProgramName(name));
  }
});
