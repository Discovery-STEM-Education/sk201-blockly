import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import {pythonGenerator} from 'blockly/python';
import {mainBlocks, MAIN_BLOCK} from '../src/blocks/main.js';
import {lineFollowingBlocks, forBlock as line} from '../src/blocks/line-following.js';
import {robotBlocks, forBlock as robot} from '../src/blocks/robot.js';
import {forBlock} from '../src/generators/python.js';
import {generateProgram} from '../src/program.js';
import {toolbox} from '../src/toolbox.js';

Blockly.common.defineBlocks({...mainBlocks, ...lineFollowingBlocks, ...robotBlocks});
Object.assign(pythonGenerator.forBlock, forBlock, line, robot);

const entries = toolbox.contents.flatMap(category => category.contents || [])
  .filter(entry => entry.type in robot || entry.type in line);

function add(workspace, type) {
  const entry = entries.find(item => item.type === type);
  return Blockly.serialization.blocks.append(entry, workspace);
}

test('every robot toolbox entry generates Python with its default arguments', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const visibleTypes = Object.keys({...robot, ...line}).filter(type => !['initialize_five', 'turn_deviation', 'robot_get_instant_incoder'].includes(type));
  assert.deepEqual(entries.map(entry => entry.type).sort(), visibleTypes.sort());
  let next = workspace.newBlock(MAIN_BLOCK).getInput('BODY').connection;
  for (const {type} of entries) {
    let block = add(workspace, type);
    if (block.outputConnection) {
      const display = add(workspace, 'robot_print');
      display.getInput('CONTENT').connection.connect(block.outputConnection);
      block = display;
    }
    next.connect(block.previousConnection);
    next = block.nextConnection;
  }
  const code = generateProgram(pythonGenerator, workspace);
  assert.equal(code.match(/import robot/g).length, 1);
  assert.equal(code.match(/^    robot\./gm).length, entries.length);
  assert.match(code, /robot\.WER_InitRobot\(1, -1, 2, 1, 1\)/);
  assert.match(code, /robot\.set_double_motor_encoder\(1, 40, 2, 40, 1, 360\)/);
  assert.match(code, /robot\.print\(robot\.get_encoder\(1\)\)/);
  assert.match(code, /robot\.print\(robot\.get_mic\(\)\)/);
  assert.match(code, /robot\.WER_Around\(40, -40, 15\)/);
  assert.match(code, /robot\.WER_SetMotor_K\(0, 0\)/);
  assert.doesNotMatch(code, /instant_incoder|undefined|NaN|AdvancedWay_CS/);
});

test('sensor expressions replace shadows and survive a project reload', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const main = workspace.newBlock(MAIN_BLOCK);
  const motor = add(workspace, 'robot_set_motor_time');
  main.getInput('BODY').connection.connect(motor.previousConnection);
  motor.setFieldValue('4', 'MOTOR');
  motor.getInputTargetBlock('TIME').setFieldValue(0.25, 'NUM');
  const sensor = add(workspace, 'robot_get_channel_gray');
  sensor.setFieldValue('12', 'PORT');
  sensor.setFieldValue('5', 'CHANNEL');
  motor.getInput('SPEED').connection.connect(sensor.outputConnection);
  Blockly.serialization.workspaces.load(Blockly.serialization.workspaces.save(workspace), workspace);
  assert.match(generateProgram(pythonGenerator, workspace),
    /robot\.set_motor_time\(4, robot\.get_channel_gray\(12, 5\), 0\.25\)/);
});

test('Advanced contains drive and stop commands and line following keeps turns', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const types = name => toolbox.contents.find(category => category.name === name)
    .contents.map(entry => entry.type);
  assert.deepEqual(types('Advanced'), ['robot_wer_setmotor_k', 'robot_stop_drive', 'robot_wer_setmotor_t', 'robot_wer_setmotor_e']);
  assert.ok(types('Line Following').includes('robot_wer_around'));
  for (const type of [...types('Advanced').filter(type => type !== 'robot_stop_drive'), 'robot_wer_around', 'robot_set_double_motor_time']) {
    assert.equal(add(workspace, type).getInputsInline(), true);
  }
});

test('turn deviation dropdown generates the selected code after reload', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const main = workspace.newBlock(MAIN_BLOCK);
  const turn = add(workspace, 'robot_wer_around');
  main.getInput('BODY').connection.connect(turn.previousConnection);
  for (const [label, code] of [['left', '1'], ['right', '5'], ['center', '15']]) {
    const current = workspace.getBlocksByType('robot_wer_around')[0];
    assert.equal(current.getInput('DEVIATION'), null);
    const dropdown = workspace.newBlock('turn_settings');
    dropdown.setFieldValue(code, 'DEVIATION');
    assert.equal(dropdown.getField('DEVIATION').getText(), label);
    current.compose(dropdown);
    dropdown.dispose();
    Blockly.serialization.workspaces.load(Blockly.serialization.workspaces.save(workspace), workspace);
    assert.ok(generateProgram(pythonGenerator, workspace).includes(`robot.WER_Around(40, -40, ${code})`));
  }
});

test('older turns keep their deviation socket until a direction is selected', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const main = workspace.newBlock(MAIN_BLOCK);
  const turn = Blockly.serialization.blocks.append({
    type: 'robot_wer_around',
    inputs: {DEVIATION: {shadow: {type: 'math_number', fields: {NUM: 7}}}},
  }, workspace);
  main.getInput('BODY').connection.connect(turn.previousConnection);
  assert.match(generateProgram(pythonGenerator, workspace), /WER_Around\(40, -40, 7\)/);
  const settings = workspace.newBlock('turn_settings');
  turn.compose(settings);
  assert.equal(turn.getInput('DEVIATION'), null);
  assert.match(generateProgram(pythonGenerator, workspace), /WER_Around\(40, -40, 15\)/);
});

test('Get Encoder takes one motor port and can be displayed', t => {
  const workspace = new Blockly.Workspace();
  t.after(() => workspace.dispose());
  const display = add(workspace, 'robot_print');
  const encoder = add(workspace, 'robot_get_encoder');
  workspace.newBlock(MAIN_BLOCK).getInput('BODY').connection.connect(display.previousConnection);
  display.getInput('CONTENT').connection.connect(encoder.outputConnection);
  for (const port of ['1', '2', '3', '4']) {
    encoder.setFieldValue(port, 'MOTOR');
    assert.ok(generateProgram(pythonGenerator, workspace).includes(`robot.print(robot.get_encoder(${port}))`));
  }
});
