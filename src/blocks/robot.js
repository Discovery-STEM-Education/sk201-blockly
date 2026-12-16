import * as Blockly from 'blockly';
import {channel, content, motor, number, port, robotBlock} from './robot-call.js';

const motors = robotBlock.bind(null, 215);
const sensors = robotBlock.bind(null, 165);
const controller = robotBlock.bind(null, 25);
const speed = () => number('SPEED', 40);
const time = () => number('TIME', 1);
const encoder = () => number('ENCODER', 360);
const pair = () => [motor('MOTOR1'), number('SPEED1', 40), motor('MOTOR2', 2), number('SPEED2', 40)];

const motorBlocks = [
  motors('set_motor', 'motor %1 speed %2', [motor(), speed()]),
  motors('set_motor_time', 'motor %1 speed %2 for %3 seconds', [motor(), speed(), time()]),
  motors('set_motor_encoder', 'motor %1 at %2 for %3 counts', [motor(), speed(), encoder()]),
  motors('set_double_motor_time', 'motor %1 at %2 and %3 at %4\nfor %5 seconds',
    [...pair(), time()]),
  motors('set_double_motor_encoder', 'motor %1 at %2 and %3 at %4\nuntil encoder %5 reaches %6',
    [...pair(), motor('ENC_PORT'), encoder()]),
  motors('reset_encoder', 'reset encoder %1', [motor()]),
  motors('get_encoder', 'get encoder %1', [motor()], 'Number'),
];

const sensorBlocks = [
  sensors('get_channel_gray', 'grayscale port %1 channel %2', [port(), channel()], 'Number'),
  ...[
    ['gray', 'grayscale'],
    ['touch', 'touch'],
    ['ultra_sonic', 'ultrasonic distance'],
    ['flame', 'flame'],
    ['temperature', 'temperature'],
    ['magnet', 'magnetic field'],
    ['light', 'light'],
    ['humidity', 'humidity'],
    ['infrared', 'infrared'],
    ['angle', 'angle'],
    ['color', 'color'],
    ['ai', 'analog input'],
  ].map(([method, label]) => sensors('get_' + method, label + ' port %1', [port()], 'Number')),
  sensors('get_mic', 'microphone level', [], 'Number'),
];

const controllerBlocks = [
  controller('sleep', 'wait %1 seconds', [time()]),
  controller('print', 'display %1', [content]),
  controller('clear', 'clear display'),
  controller('beep', 'beep %1 Hz for %2 seconds', [number('FREQUENCY', 440), time()]),
  controller('smart_led', 'LED port %1 mode %2 cycle %3\nred %4 green %5 blue %6',
    [port(), number('MODEL', 1), number('CYCLE', 1), number('RED', 255), number('GREEN', 0), number('BLUE', 0)]),
  controller('set_do', 'set digital output %1 to %2', [port(), number('VALUE', 1)]),
  controller('check_key', 'key %1 state', [number('KEY', 1)], 'Number'),
  controller('reset_timer', 'reset timer %1', [number('TIMER', 1)]),
  controller('get_timer_ms', 'timer %1 in ms', [number('TIMER', 1)], 'Number'),
  controller('set_ee', 'memory address %1 set to %2', [number('ADDRESS', 0), number('VALUE', 0)]),
  controller('get_ee', 'read memory address %1', [number('ADDRESS', 0)], 'Number'),
];

const groups = [
  ['Motors', motorBlocks],
  ['Sensors', sensorBlocks],
  ['Controller', controllerBlocks],
];
// Keep old projects readable without offering the unverified reporter in Motors.
const legacyInstant = motors('get_instant_incoder', 'instant encoder %1', [motor()], 'Number');
const modules = [...groups.flatMap(([, blocks]) => blocks), legacyInstant];
export const robotBlocks = Blockly.common.createBlockDefinitionsFromJsonArray(
  modules.map(({block}) => block),
);
export const forBlock = Object.assign(Object.create(null), ...modules.map(item => item.forBlock));
export const robotCategories = groups.map(([name, blocks]) => ({
  kind: 'category', name, colour: blocks[0].block.colour,
  contents: blocks.map(({block, inputs}) => ({kind: 'block', type: block.type, inputs})),
}));
