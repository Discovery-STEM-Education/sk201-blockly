import * as Blockly from 'blockly';
import { INITIALIZE, LINE_FOLLOW_COLOUR } from './constants.js';

Blockly.Extensions.register('initialize_default_ports', function () {
  this.setFieldValue('2', 'RIGHT_MOTOR_PORT');
});

export const forBlock = Object.create(null);

forBlock[INITIALIZE] = function (block, generator) {
  const left_motor_port = Number.parseInt(block.getFieldValue('LEFT_MOTOR_PORT'));
  const left_motor_power = Number.parseInt(block.getFieldValue('LEFT_MOTOR_POWER'));
  const right_motor_port = Number.parseInt(block.getFieldValue('RIGHT_MOTOR_PORT'));
  const right_motor_power = Number.parseInt(block.getFieldValue('RIGHT_MOTOR_POWER'));
  const sensor_port = Number.parseInt(block.getFieldValue('SENSOR_PORT'));
    
    return `robot.WER_InitRobot(${left_motor_port}, ${left_motor_power/100}, ${right_motor_port}, ${right_motor_power/100}, ${sensor_port})\n`;
};

export const initialize =
    {
        type: INITIALIZE,
        colour: LINE_FOLLOW_COLOUR,
        extensions: ['initialize_default_ports'],
        message0: 'set up line following',
        message1: 'left motor %1 power %2 %%',
        args1: [
            {
                type: 'field_dropdown',
                name: 'LEFT_MOTOR_PORT',
                options: [
                    ['A', '1'],
                    ['B', '2'],
                    ['C', '3'],
                    ['D', '4'],
                ],
            },
            {
                type: 'field_number',
                name: 'LEFT_MOTOR_POWER',
                value: -100,
                min: -100,
                max: 100,
                precision: 1,
            },
        ],
        message2: 'right motor %1 power %2 %%',
        args2: [
            {
                type: 'field_dropdown',
                name: 'RIGHT_MOTOR_PORT',
                options: [
                    ['A', '1'],
                    ['B', '2'],
                    ['C', '3'],
                    ['D', '4'],
                ],
            },
            {
                type: 'field_number',
                name: 'RIGHT_MOTOR_POWER',
                value: 100,
                min: -100,
                max: 100,
                precision: 1,
            },
        ],
        message3: 'integrated sensor port %1',
        args3: [
            {
                type: 'field_dropdown',
                name: 'SENSOR_PORT',
                options: [
                    ['1', '1'],
                    ['2', '2'],
                    ['3', '3'],
                    ['4', '4'],
                    ['5', '5'],
                    ['6', '6'],
                    ['7', '7'],
                    ['8', '8'],
                    ['9', '9'],
                    ['10', '10'],
                    ['11', '11'],
                    ['12', '12'],
                ],
            },
        ],
        tooltip: 'Set the motor ports, motor power, and sensor port for line following.',
        helpUrl: '',
        previousStatement: null,
        nextStatement: null,
    };
