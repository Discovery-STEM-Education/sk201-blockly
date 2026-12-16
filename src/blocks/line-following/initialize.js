import {INITIALIZE, LINE_FOLLOW_COLOUR} from './constants.js';
import {motor, port, robotCall} from '../robot-call.js';

const power = (name, value) => ({
  type: 'field_number', name, value, min: -100, max: 100, precision: 1,
});

function setup(type, method, sensorNames) {
  const block = {
    type,
    colour: LINE_FOLLOW_COLOUR,
    message0: 'set up line following',
    message1: 'left motor %1 power %2 %%',
    args1: [motor('LEFT_MOTOR_PORT'), power('LEFT_MOTOR_POWER', -100)],
    message2: 'right motor %1 power %2 %%',
    args2: [motor('RIGHT_MOTOR_PORT', 2), power('RIGHT_MOTOR_POWER', 100)],
    message3: sensorNames.length === 1
      ? 'integrated sensor port %1'
      : 'sensor ports left to right %1 %2 %3 %4 %5',
    args3: sensorNames.map((name, i) => port(name, i + 1)),
    tooltip: 'Set the motor ports, power and grayscale sensors before following a line.',
    previousStatement: null,
    nextStatement: null,
  };
  function generate(block, generator) {
    const field = name => Number(block.getFieldValue(name));
    return robotCall(generator, method, [
      field('LEFT_MOTOR_PORT'), field('LEFT_MOTOR_POWER') / 100,
      field('RIGHT_MOTOR_PORT'), field('RIGHT_MOTOR_POWER') / 100,
      ...sensorNames.map(field),
    ]) + '\n';
  }
  return {block, forBlock: {[type]: generate}};
}

export const {block: initialize, forBlock} = setup(INITIALIZE, 'WER_InitRobot', ['SENSOR_PORT']);
export const initializeFive = setup('initialize_five', 'WER_InitRobot_5', ['S1', 'S2', 'S3', 'S4', 'S5']);
