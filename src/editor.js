import {prepareProgram, wrapProgram} from './program.js';
import {saveFile} from './files.js';

const PYTHON_STORAGE_KEY = 'sk201-python-source';
const MODES = ['blocks', 'python'];

export function setupEditor(onBlocksVisible, getBlocksCode) {
  const editor = document.getElementById('pythonEditor');
  const lineNumbers = document.getElementById('lineNumbers');
  const saveStatus = document.getElementById('pythonSaveStatus');
  let mode = 'blocks';
  let switching = false;

  editor.value = wrapProgram('# Write your robot program here.');
  try {
    editor.value = localStorage.getItem(PYTHON_STORAGE_KEY) ?? editor.value;
  } catch {
    saveStatus.textContent = 'Local saving unavailable';
  }

  const updateLines = () => {
    const count = editor.value.split('\n').length;
    lineNumbers.textContent = Array.from({length: count}, (_, i) => i + 1).join('\n');
    lineNumbers.scrollTop = editor.scrollTop;
  };

  const saveSource = () => {
    updateLines();
    try {
      localStorage.setItem(PYTHON_STORAGE_KEY, editor.value);
      saveStatus.textContent = 'Saved locally';
    } catch {
      saveStatus.textContent = 'Could not save locally';
    }
  };

  const setMode = (nextMode) => {
    mode = nextMode;
    for (const name of MODES) {
      const active = name === mode;
      document.getElementById(`${name}Workspace`).hidden = !active;
      const button = document.getElementById(`${name}Mode`);
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    document.getElementById('modeHint').textContent = mode === 'blocks'
      ? 'Place blocks inside Main to run them. Loose blocks are inactive.'
      : 'Your Python program is separate from your blocks. Tab inserts four spaces.';
    if (mode === 'python') {
      editor.focus();
      updateLines();
    } else {
      onBlocksVisible();
    }
  };

  editor.addEventListener('input', saveSource);
  editor.addEventListener('scroll', () => {
    lineNumbers.scrollTop = editor.scrollTop;
  });
  editor.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.key !== 'Tab') return;
    event.preventDefault();
    editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end');
    saveSource();
  });
  document.getElementById('blocksMode').addEventListener('click', () => {
    if (!switching) setMode('blocks');
  });
  document.getElementById('pythonMode').addEventListener('click', async () => {
    if (mode === 'python' || switching) return;
    switching = true;
    const status = document.getElementById('downloadStatus');
    try {
      const copy = window.confirm(
        'Copy the code from your blocks into the Python editor?\n\n' +
        'OK: copy blocks code. Cancel: open your existing Python unchanged.',
      );
      if (copy) {
        const code = getBlocksCode();
        const previousSource = editor.value;
        if (previousSource.trim() && window.confirm(
          'Save your existing Python to a .py file before replacing it?\n\n' +
          'OK: save first. Cancel: replace without saving a file.',
        )) {
          const saved = await saveFile(prepareProgram(previousSource), true);
          if (!saved) {
            status.textContent = 'Save cancelled. Your Python has not been replaced.';
            return;
          }
        }
        // A file may have been opened while the Save As dialog was active.
        if (editor.value !== previousSource || mode !== 'blocks') return;
        editor.value = code;
        saveSource();
        status.textContent = 'Copied blocks code into Python';
      }
      setMode('python');
    } catch (error) {
      status.textContent = `Could not switch to Python: ${error.message}`;
    } finally {
      switching = false;
    }
  });
  updateLines();

  return {
    getMode: () => mode,
    getSource: () => editor.value,
    setSource(source) {
      editor.value = source;
      saveSource();
    },
    setMode,
  };
}
