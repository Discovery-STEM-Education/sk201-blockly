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

test('Initialise preserves both sensor configurations across toggles and reloads', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  let block = workspace.newBlock('initialize');
  const settings = workspace.newBlock('initialize_settings');
  const code = () => lineFollowingGenerators[block.type](block, pythonGenerator);
  block.setFieldValue('9', 'SENSOR_PORT');
  block.setFieldValue(-75, 'LEFT_MOTOR_POWER');
  settings.setFieldValue('TRUE', 'FIVE');
  block.compose(settings);
  assert.equal(block.getField('SENSOR_PORT'), null);
  block.setFieldValue('12', 'S3');
  const saved = Blockly.serialization.blocks.save(block);
  block = Blockly.serialization.blocks.append(saved, workspace);
  assert.equal(code(), 'robot.WER_InitRobot_5(1, -0.75, 2, 1, 1, 2, 12, 4, 5)\n');
  settings.setFieldValue('FALSE', 'FIVE');
  block.compose(settings);
  assert.equal(code(), 'robot.WER_InitRobot(1, -0.75, 2, 1, 9)\n');
  settings.setFieldValue('TRUE', 'FIVE');
  block.compose(settings);
  assert.equal(block.getFieldValue('S3'), '12');
});

test('old five-sensor projects still load with the correct ports', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const block = Blockly.serialization.blocks.append({
    type: 'initialize_five', fields: {S1: '7', S5: '10'},
  }, workspace);
  assert.equal(lineFollowingGenerators[block.type](block, pythonGenerator),
    'robot.WER_InitRobot_5(1, -1, 2, 1, 7, 2, 3, 4, 10)\n');
});
