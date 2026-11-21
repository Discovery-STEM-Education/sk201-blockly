import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as Blockly from 'blockly';
import {pythonGenerator} from 'blockly/python';
import {MAIN_BLOCK, mainBlocks} from '../src/blocks/main.js';
import {
  LINE_FOLLOW,
  lineFollowingBlocks,
  forBlock as lineFollowingGenerators,
} from '../src/blocks/line-following.js';
import {forBlock as lineFollowGenerators} from '../src/blocks/line-following/line-follow.js';
import {forBlock as standardGenerators} from '../src/generators/python.js';
import {generateProgram} from '../src/program.js';

Blockly.common.defineBlocks(mainBlocks);
Blockly.common.defineBlocks(lineFollowingBlocks);
Object.assign(pythonGenerator.forBlock, standardGenerators, lineFollowingGenerators);

test('collection registers per-file generators and separates adjacent commands', () => {
  assert.equal(lineFollowingGenerators[LINE_FOLLOW], lineFollowGenerators[LINE_FOLLOW]);
  const workspace = new Blockly.Workspace();
  try {
    const main = workspace.newBlock(MAIN_BLOCK);
    const first = workspace.newBlock(LINE_FOLLOW);
    const second = workspace.newBlock(LINE_FOLLOW);
    second.setFieldValue('5', 'INTERSECTION');
    second.setFieldValue(60, 'SPEED');
    main.getInput('BODY').connection.connect(first.previousConnection);
    first.nextConnection.connect(second.previousConnection);
    const code = generateProgram(pythonGenerator, workspace);
    assert.match(code, /    robot\.WER_LineWay_C\(40, 1, 0\.05\)\n    robot\.WER_LineWay_C\(60, 5, 0\.05\)\n/);
  } finally {
    workspace.dispose();
  }
});

test('per-file generator uses the optional crossing time after project reload', () => {
  const workspace = new Blockly.Workspace();
  try {
    const block = workspace.newBlock(LINE_FOLLOW);
    block.loadExtraState({crossing: true});
    block.setFieldValue(0.75, 'CROSSING_TIME');
    const state = Blockly.serialization.workspaces.save(workspace);
    Blockly.serialization.workspaces.load(state, workspace);
    const restored = workspace.getBlocksByType(LINE_FOLLOW)[0];
    assert.equal(
      lineFollowingGenerators[LINE_FOLLOW](restored, pythonGenerator),
      'robot.WER_LineWay_C(40, 1, 0.75)\n',
    );
  } finally {
    workspace.dispose();
  }
});
