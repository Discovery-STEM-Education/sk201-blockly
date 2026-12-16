import * as Blockly from 'blockly';
import {Order} from 'blockly/python';
import {LINE_FOLLOW_COLOUR} from './constants.js';
import {number, robotBlock, robotCall} from '../robot-call.js';

const directions = [['center', '15'], ['left', '1'], ['right', '5']];

// Older projects used a number, expression or dropdown shadow in this socket.
export const deviation = {
  type: 'turn_deviation',
  colour: LINE_FOLLOW_COLOUR,
  output: 'Number',
  message0: '%1',
  args0: [{type: 'field_dropdown', name: 'DEVIATION', options: directions}],
};
export const deviationCode = block => [block.getFieldValue('DEVIATION'), Order.ATOMIC];

Blockly.common.defineBlocksWithJsonArray([{
  type: 'turn_settings',
  colour: LINE_FOLLOW_COLOUR,
  message0: 'deviation %1',
  args0: [{type: 'field_dropdown', name: 'DEVIATION', options: [...directions, ['custom', 'custom']]}],
}]);

Blockly.Extensions.registerMutator('turn_settings_cog', {
  saveExtraState() {
    return {direction: this.direction_};
  },

  loadExtraState(state) {
    const valid = directions.some(([, code]) => code === state.direction);
    this.setDirection_(valid ? state.direction : 'custom');
  },

  decompose(workspace) {
    const settings = workspace.newBlock('turn_settings');
    settings.setFieldValue(this.direction_, 'DEVIATION');
    settings.initSvg();
    return settings;
  },

  compose(settings) {
    this.setDirection_(settings.getFieldValue('DEVIATION'));
  },

  setDirection_(direction) {
    if (direction === this.direction_) return;
    this.direction_ = direction;
    if (direction === 'custom') {
      this.appendEndRowInput('DEVIATION_ROW');
      this.appendValueInput('DEVIATION').setCheck('Number').appendField('deviation');
    } else if (this.getInput('DEVIATION')) {
      this.removeInput('DEVIATION');
      this.removeInput('DEVIATION_ROW');
    }
  },
}, function () {
  // Projects predating the cog have no extraState and need the original socket.
  this.setDirection_('custom');
});

export const turn = robotBlock(LINE_FOLLOW_COLOUR, 'WER_Around',
  'turn to line left %1 right %2', [number('LEFT_SPEED', 40), number('RIGHT_SPEED', -40)]);
turn.block.mutator = 'turn_settings_cog';
turn.block.tooltip = 'Turn to the line. Choose deviation in the cog.';
turn.extraState = {direction: '15'};
turn.forBlock[turn.block.type] = (block, generator) => {
  const value = name => generator.valueToCode(block, name, Order.NONE);
  const direction = block.direction_ === 'custom' ? value('DEVIATION') || '15' : block.direction_;
  return robotCall(generator, 'WER_Around', [
    value('LEFT_SPEED') || '40', value('RIGHT_SPEED') || '-40', direction,
  ]) + '\n';
};
