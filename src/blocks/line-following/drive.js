import {LINE_FOLLOW_COLOUR} from './constants.js';
import {motor, number, robotBlock} from '../robot-call.js';

const command = robotBlock.bind(null, LINE_FOLLOW_COLOUR);
const speed = () => number('SPEED', 40);
const time = () => number('TIME', 1);
const encoder = () => [motor('ENC_PORT'), number('ENCODE', 360)];
const wheels = (right = 40) => [number('LEFT_SPEED', 40), number('RIGHT_SPEED', right)];

export const lineCommands = [
  command('WER_Set_GrayscaleSensor', 'set up grayscale sensor'),
  command('WER_AdvancedWay_T', 'line follow at %1 for %2 seconds', [speed(), time()]),
  command('WER_AdvancedWay_E', 'line follow at speed %1\nuntil encoder %2 reaches %3',
    [speed(), ...encoder()]),
  command('WER_AdvancedWay_K', 'line follow at speed %1', [speed()]),
];

export const drive = [
  command('WER_SetMotor_K', 'drive left %1 right %2', wheels()),
  command('WER_SetMotor_T', 'drive left %1 right %2 for %3 s', [...wheels(), time()]),
  command('WER_SetMotor_E', 'drive left %1 right %2\nuntil encoder %3 reaches %4',
    [...wheels(), ...encoder()]),
];
