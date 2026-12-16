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
  assert.equal(entries.length, Object.keys(robot).length + Object.keys(line).length);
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
  assert.match(code, /robot\.WER_InitRobot_5\(1, -1, 2, 1, 1, 2, 3, 4, 5\)/);
  assert.match(code, /robot\.set_double_motor_encoder\(1, 40, 2, 40, 1, 360\)/);
  assert.match(code, /robot\.print\(robot\.get_instant_incoder\(1\)\)/);
  assert.match(code, /robot\.print\(robot\.get_mic\(\)\)/);
  assert.match(code, /robot\.WER_Around\(40, -40, 0\)/);
  assert.doesNotMatch(code, /undefined|NaN|AdvancedWay_CS/);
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
