import {robotBlocks, forBlock as robotGenerators} from './blocks/robot.js';
import * as Blockly from 'blockly';
import {pythonGenerator} from 'blockly/python';
import {forBlock} from './generators/python.js';
import {MAIN_BLOCK, mainBlocks, updateProgramBlocks} from './blocks/main.js';
import {
  lineFollowingBlocks,
  forBlock as lineFollowingGenerators,
} from './blocks/line-following.js';
import {save, load} from './serialization.js';
import {toolbox} from './toolbox.js';
import {setupRobotSerial} from './robot-serial.js';
import {generateProgram, prepareProgram} from './program.js';
import {setupEditor} from './editor.js';
import {setupPaneResize, setupCompactLayout} from './layout.js';
import {setupProjectFiles} from './project-files.js';
import {setupTheme} from './theme.js';
import {setupPreviewZoom} from './preview-zoom.js';
import {setupPythonHelp} from './python-help.js';
import './index.css';

Blockly.common.defineBlocks(mainBlocks);
Blockly.common.defineBlocks(robotBlocks);
Blockly.common.defineBlocks(lineFollowingBlocks);

pythonGenerator.addReservedWords('main,robot');
Object.assign(pythonGenerator.forBlock, forBlock, lineFollowingGenerators, robotGenerators);
const blocklyDiv = document.getElementById('blocklyDiv');
const theme = setupTheme();
const compact = setupCompactLayout();
// Leave room for the category rail and the widest robot flyout on small phones.
const startScale = compact.matches ? Math.min(0.65, Math.max(0.5, (window.innerWidth - 116) / 350)) : 0.9;
const workspace = Blockly.inject(blocklyDiv, {
  toolbox,
  theme: theme.getBlocklyTheme(),
  maxInstances: {[MAIN_BLOCK]: 1},
  grid: {spacing: 24, length: 2, colour: '#dce3ed', snap: false},
  zoom: {controls: true, wheel: true, startScale, pinch: true},
  trashcan: true,
});
theme.attachWorkspace(workspace);
const codeDiv = document.querySelector('#generatedCode code');
setupPreviewZoom();
setupPythonHelp();
const editor = setupEditor(
  () => Blockly.svgResize(workspace),
  () => {
    updateCode();
    return generatedCode;
  },
);
setupPaneResize(blocklyDiv, () => Blockly.svgResize(workspace));
let generatedCode = '';

const updateCode = () => {
  updateProgramBlocks(workspace);
  generatedCode = generateProgram(pythonGenerator, workspace);
  codeDiv.textContent = generatedCode;
};
load(workspace);
updateCode();
workspace.addChangeListener((event) => {
  if (event.isUiEvent) return;
  save(workspace);
  if (event.type !== Blockly.Events.FINISHED_LOADING && !workspace.isDragging()) updateCode();
});
setupRobotSerial(() => editor.getMode() === 'python'
  ? prepareProgram(editor.getSource())
  : generatedCode);
setupProjectFiles(workspace, editor, updateCode);
