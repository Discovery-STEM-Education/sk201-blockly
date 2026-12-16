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
  initializeFive,
  forBlock as initializeGenerators,
} from './line-following/initialize.js';

import {drive} from './line-following/drive.js';

// Add each block and its generators here when extending this collection.
const blockModules = [
  {block: initialize, forBlock: initializeGenerators},
  initializeFive,
  {block: line_follow, forBlock: lineFollowGenerators},
  ...drive,
];

export const LINE_FOLLOWING_BLOCKS = blockModules.map(({block}) => block);

export const TOOLBOX_LINE_FOLLOWING_BLOCKS = blockModules.map(({block: {type}, inputs}) => ({
  kind: 'block',
  type, inputs,
}));

export const forBlock = Object.assign(
  Object.create(null),
  ...blockModules.map(module => module.forBlock),
);

export const lineFollowingBlocks =
  Blockly.common.createBlockDefinitionsFromJsonArray(LINE_FOLLOWING_BLOCKS);
