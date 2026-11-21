import * as Blockly from 'blockly';
import {save} from './serialization.js';
import {prepareProgram} from './program.js';
import {saveFile} from './files.js';
import {normalizeProgramName} from './program-name.js';

const PROGRAM_NAME_STORAGE_KEY = 'sk201-program-name';

export function setupProjectFiles(workspace, editor, updateCode) {
  const fileInput = document.getElementById('fileInput');
  const fileStatus = document.getElementById('downloadStatus');
  const programNameInput = document.getElementById('programName');
  try {
    programNameInput.value = localStorage.getItem(PROGRAM_NAME_STORAGE_KEY) || 'ProgramA';
  } catch {
    // Keep the default name when local storage is unavailable.
  }
  programNameInput.addEventListener('change', () => {
    try {
      programNameInput.value = normalizeProgramName(programNameInput.value);
      localStorage.setItem(PROGRAM_NAME_STORAGE_KEY, programNameInput.value);
    } catch (error) {
      fileStatus.textContent = error.message;
    }
  });
  document.getElementById('openFile').addEventListener('click', () => fileInput.click());
  document.getElementById('saveFile').addEventListener('click', async () => {
    const isPython = editor.getMode() === 'python';
    const content = isPython ? prepareProgram(editor.getSource()) : JSON.stringify({
      format: 'sk201-project',
      version: 1,
      workspace: Blockly.serialization.workspaces.save(workspace),
      python: editor.getSource(),
      programName: programNameInput.value,
    }, null, 2);
    try {
      const saved = await saveFile(content, isPython);
      fileStatus.textContent = saved
        ? (isPython ? 'Python file saved' : 'SK201 project saved (blocks and Python)')
        : 'Save cancelled';
    } catch (error) {
      fileStatus.textContent = `Could not save file: ${error.message}`;
    }
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
      const content = await file.text();
      if (/\.py$/i.test(file.name)) {
        programNameInput.value = normalizeProgramName(file.name);
        programNameInput.dispatchEvent(new Event('change'));
        editor.setSource(content);
        editor.setMode('python');
      } else {
        const project = JSON.parse(content);
        const projectName = normalizeProgramName(project.programName ?? 'ProgramA');
        if (project.format !== 'sk201-project' || project.version !== 1 ||
            !project.workspace || typeof project.workspace !== 'object' ||
            Array.isArray(project.workspace) || typeof project.python !== 'string') {
          throw new Error('Choose an SK201 (.sk201) project or a Python (.py) file.');
        }
        // Validate in a separate workspace before replacing the current project.
        const temporary = new Blockly.Workspace();
        try {
          Blockly.serialization.workspaces.load(project.workspace, temporary);
        } finally {
          temporary.dispose();
        }
        const previous = Blockly.serialization.workspaces.save(workspace);
        try {
          Blockly.serialization.workspaces.load(project.workspace, workspace);
        } catch (error) {
          Blockly.serialization.workspaces.load(previous, workspace);
          throw error;
        }
        editor.setSource(project.python);
        programNameInput.value = projectName;
        programNameInput.dispatchEvent(new Event('change'));
        save(workspace);
        updateCode();
        editor.setMode('blocks');
      }
      fileStatus.textContent = `Opened ${file.name}`;
    } catch (error) {
      fileStatus.textContent = `Could not open file: ${error.message}`;
    } finally {
      fileInput.value = '';
    }
  });
}
