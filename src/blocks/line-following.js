import * as Blockly from 'blockly';

import {
  LINE_FOLLOW,
  LINE_FOLLOW_COLOUR,
} from './line-following/constants.js';

export {LINE_FOLLOW, LINE_FOLLOW_COLOUR};

import {
  line_follow,
  forBlock as lineFollowGenerators,
} from './line-following/line-follow.js';
import {
  initialize,
  legacyInitialize,
  forBlock as initializeGenerators,
} from './line-following/initialize.js';

import {turn, deviation, deviationCode} from './line-following/turn.js';
import {drive, lineCommands} from './line-following/drive.js';

// Add each block and its generators here when extending this collection.
const lineModules = [
  {block: initialize, forBlock: initializeGenerators},
  {block: line_follow, forBlock: lineFollowGenerators},
  ...lineCommands,
  turn,
];
const blockModules = [...lineModules, ...drive];

export const LINE_FOLLOWING_BLOCKS = blockModules.map(({block}) => block);

const toolboxEntry = ({block: {type}, inputs, extraState}) => ({
  kind: 'block',
  type, inputs, extraState,
});

export const TOOLBOX_LINE_FOLLOWING_BLOCKS = lineModules.map(toolboxEntry);
export const TOOLBOX_ADVANCED_BLOCKS = drive.map(toolboxEntry);

export const forBlock = Object.assign(
  Object.create(null),
  {[deviation.type]: deviationCode},
  ...blockModules.map(module => module.forBlock),
);

export const lineFollowingBlocks =
  Blockly.common.createBlockDefinitionsFromJsonArray([...LINE_FOLLOWING_BLOCKS, legacyInitialize, deviation]);
