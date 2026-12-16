import {LINE_FOLLOW_COLOUR} from './constants.js';
import {motor, number, robotBlock} from '../robot-call.js';

const command = robotBlock.bind(null, LINE_FOLLOW_COLOUR);
const speed = () => number('SPEED', 40);
const time = () => number('TIME', 1);
const encoder = () => [motor('ENC_PORT'), number('ENCODE', 360)];
const wheels = (right = 40) => [number('LEFT_SPEED', 40), number('RIGHT_SPEED', right)];

export const drive = [
  command('WER_Set_GrayscaleSensor', 'set up grayscale sensor'),
  command('WER_AdvancedWay_T', 'follow line at speed %1 for %2 seconds', [speed(), time()]),
  command('WER_AdvancedWay_E', 'follow line at speed %1 until encoder %2 reaches %3',
    [speed(), ...encoder()]),
  command('WER_AdvancedWay_K', 'follow line at speed %1', [speed()]),
  command('WER_Around', 'turn to line left speed %1 right speed %2 deviation %3',
    [...wheels(-40), number('DEVIATION', 0)]),
  command('WER_SetMotor_K', 'drive left %1 right %2', wheels()),
  command('WER_SetMotor_T', 'drive left %1 right %2 for %3 seconds', [...wheels(), time()]),
  command('WER_SetMotor_E', 'drive left %1 right %2 until encoder %3 reaches %4',
    [...wheels(), ...encoder()]),
];
