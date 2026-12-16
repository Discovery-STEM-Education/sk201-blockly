import * as Blockly from 'blockly';
import {INITIALIZE, LINE_FOLLOW_COLOUR} from './constants.js';
import {motor, port, robotCall} from '../robot-call.js';

const LEGACY_FIVE = 'initialize_five';
const sensorNames = five => five ? ['S1', 'S2', 'S3', 'S4', 'S5'] : ['SENSOR_PORT'];
const power = (name, value) => ({
  type: 'field_number', name, value, min: -100, max: 100, precision: 1,
});

Blockly.common.defineBlocksWithJsonArray([{
  type: 'initialize_settings',
  message0: 'use five separate sensors %1',
  args0: [{type: 'field_checkbox', name: 'FIVE', checked: false}],
  colour: LINE_FOLLOW_COLOUR,
}]);

Blockly.Extensions.registerMutator('initialize_sensors', {
  saveExtraState() {
    // Blockly already saves the visible dropdowns.
    return {five: this.five_, hiddenPorts: this.hiddenPorts_};
  },

  loadExtraState(state) {
    this.setSensors_(Boolean(state.five));
    this.hiddenPorts_ = state.hiddenPorts || {};
  },

  decompose(workspace) {
    const settings = workspace.newBlock('initialize_settings');
    settings.setFieldValue(this.five_ ? 'TRUE' : 'FALSE', 'FIVE');
    settings.initSvg();
    return settings;
  },

  compose(settings) {
    this.setSensors_(settings.getFieldValue('FIVE') === 'TRUE');
  },

  setSensors_(five) {
    if (this.five_ === five) return;
    const restore = this.hiddenPorts_ || {};
    this.hiddenPorts_ = {};
    if (this.getInput('SENSORS')) {
      for (const name of sensorNames(this.five_)) {
        this.hiddenPorts_[name] = this.getFieldValue(name);
      }
      this.removeInput('SENSORS');
    }
    this.five_ = five;
    const row = this.appendDummyInput('SENSORS')
      .appendField(five ? 'sensor ports left to right' : 'integrated sensor port');
    sensorNames(five).forEach((name, i) => {
      row.appendField(new Blockly.FieldDropdown(port(name, i + 1).options), name);
      if (restore[name]) this.setFieldValue(restore[name], name);
    });
  },
}, function () {
  this.setSensors_(this.type === LEGACY_FIVE);
});

export const initialize = {
  type: INITIALIZE,
  colour: LINE_FOLLOW_COLOUR,
  mutator: 'initialize_sensors',
  message0: 'Initialise',
  message1: 'left motor %1 power %2 %%',
  args1: [motor('LEFT_MOTOR_PORT'), power('LEFT_MOTOR_POWER', -100)],
  message2: 'right motor %1 power %2 %%',
  args2: [motor('RIGHT_MOTOR_PORT', 2), power('RIGHT_MOTOR_POWER', 100)],
  tooltip: 'Use the cog to switch between one integrated sensor and five separate sensors.',
  previousStatement: null,
  nextStatement: null,
};

// Keep older five-sensor projects editable without a second toolbox entry.
export const legacyInitialize = {...initialize, type: LEGACY_FIVE};

function generate(block, generator) {
  const field = name => Number(block.getFieldValue(name));
  const five = Boolean(block.getField('S1'));
  return robotCall(generator, five ? 'WER_InitRobot_5' : 'WER_InitRobot', [
    field('LEFT_MOTOR_PORT'), field('LEFT_MOTOR_POWER') / 100,
    field('RIGHT_MOTOR_PORT'), field('RIGHT_MOTOR_POWER') / 100,
    ...sensorNames(five).map(field),
  ]) + '\n';
}

export const forBlock = {[INITIALIZE]: generate, [LEGACY_FIVE]: generate};
