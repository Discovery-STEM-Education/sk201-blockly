import * as Blockly from 'blockly';

export const MAIN_BLOCK = 'program_main';
const procedureTypes = new Set(['procedures_defnoreturn', 'procedures_defreturn']);

export const mainBlocks = Blockly.common.createBlockDefinitionsFromJsonArray([{
  type: MAIN_BLOCK,
  message0: 'Main',
  message1: '%1',
  args1: [{type: 'input_statement', name: 'BODY'}],
  colour: 290,
  tooltip: 'Your program starts here. Place the blocks you want to run inside Main.',
  helpUrl: '',
}]);

export function isProgramRoot(block) {
  return block.type === MAIN_BLOCK || procedureTypes.has(block.type);
}

export function updateProgramBlocks(workspace) {
  if (!workspace.getBlocksByType(MAIN_BLOCK, false).length) {
    const main = workspace.newBlock(MAIN_BLOCK);
    main.initSvg();
    main.render();
    main.moveBy(40, 40);
  }
  for (const block of workspace.getAllBlocks(false)) {
    if (block.type === MAIN_BLOCK) block.setDeletable(false);
    const inactive = !isProgramRoot(block.getRootBlock());
    block.setDisabledReason(inactive, 'outside-main');
    block.setWarningText(inactive && !block.getParent()
      ? 'Place this block inside Main or a function to use it.' : null, 'outside-main');
  }
}
