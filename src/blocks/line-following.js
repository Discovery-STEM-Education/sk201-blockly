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
  forBlock as initializeGenerators,
} from './line-following/initialize.js';

// Add each block and its generators here when extending this collection.
const blockModules = [
  {block: line_follow, forBlock: lineFollowGenerators},
  {block: initialize, forBlock: initializeGenerators},
];

export const LINE_FOLLOWING_BLOCKS = blockModules.map(({block}) => block);

export const TOOLBOX_LINE_FOLLOWING_BLOCKS = LINE_FOLLOWING_BLOCKS.map(({type}) => ({
  kind: 'block',
  type,
}));

export const forBlock = Object.assign(
  Object.create(null),
  ...blockModules.map(module => module.forBlock),
);

export const lineFollowingBlocks =
  Blockly.common.createBlockDefinitionsFromJsonArray(LINE_FOLLOWING_BLOCKS);
