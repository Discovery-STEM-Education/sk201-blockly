import {robotCall} from '../robot-call.js';
import * as Blockly from 'blockly';
import { LINE_FOLLOW, LINE_FOLLOW_COLOUR } from './constants.js';

export const forBlock = Object.create(null);

forBlock[LINE_FOLLOW] = function (block, generator) {
  const intersection = Number.parseInt(block.getFieldValue('INTERSECTION'), 10);
  const speed = Number.parseInt(block.getFieldValue('SPEED'), 10);
  const crossingTime = block.getField('CROSSING_TIME')
    ? block.getFieldValue('CROSSING_TIME')
    : 0.05;

  return robotCall(generator, "WER_LineWay_C", [speed, intersection, crossingTime]) + "\n";
};

// The settings block displayed inside the cog.
Blockly.common.defineBlocksWithJsonArray([
  {
    type: 'line_follow_settings',
    message0: 'cross intersection time %1',
    args0: [
      {
        type: 'field_checkbox',
        name: 'CROSS',
        checked: false,
      },
    ],
    colour: LINE_FOLLOW_COLOUR,
  },
]);

Blockly.Extensions.registerMutator('line_follow_crossing', {
  saveExtraState() {
    return {crossing: Boolean(this.crossing_)};
  },

  loadExtraState(state) {
    this.crossing_ = Boolean(state.crossing);
    this.updateCrossing_();
  },

  // Open the cog's settings.
  decompose(workspace) {
    const settings = workspace.newBlock('line_follow_settings');
    settings.setFieldValue(
      this.crossing_ ? 'TRUE' : 'FALSE',
      'CROSS',
    );
    settings.initSvg();
    return settings;
  },

  // Apply the checkbox selection.
  compose(settings) {
    this.crossing_ = settings.getFieldValue('CROSS') === 'TRUE';
    this.updateCrossing_();
  },

  // Add or remove the extra row.
  updateCrossing_() {
    const exists = Boolean(this.getInput('CROSSING_ROW'));

    if (this.crossing_ && !exists) {
      this.appendDummyInput('CROSSING_ROW')
        .appendField('then cross for')
        .appendField(
          new Blockly.FieldNumber(0.05, 0),
          'CROSSING_TIME',
        )
        .appendField('seconds');
    } else if (!this.crossing_ && exists) {
      this.removeInput('CROSSING_ROW');
    }
  },
});

export const line_follow =
    {
        type: LINE_FOLLOW,
        colour: LINE_FOLLOW_COLOUR,
        mutator: 'line_follow_crossing',
        message0: 'line follow %1 intersection at speed %2',
        args0: [
            {
                type: 'field_dropdown',
                name: 'INTERSECTION',
                options: [
                    ['left', '1'],
                    ['right', '5'],
                    ['T', '15'],
                ],
            },
            {
                type: 'field_number',
                name: 'SPEED',
                value: 40,
                min: 0,
                max: 100,
                precision: 1,
            },
        ],
        tooltip: 'Follow the line until an intersection is reached.',
        helpUrl: '',
        previousStatement: null,
        nextStatement: null,
    };
