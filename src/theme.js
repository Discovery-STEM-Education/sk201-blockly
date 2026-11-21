import * as Blockly from 'blockly';

const STORAGE_KEY = 'sk201-theme';
const darkTheme = Blockly.Theme.defineTheme('sk201-dark', {
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#111c2b',
    toolboxBackgroundColour: '#192638',
    toolboxForegroundColour: '#e1eaf5',
    flyoutBackgroundColour: '#213148',
    flyoutForegroundColour: '#e1eaf5',
    flyoutOpacity: 1,
    scrollbarColour: '#71839b',
    scrollbarOpacity: 0.6,
    insertionMarkerColour: '#ffffff',
    insertionMarkerOpacity: 0.3,
  },
});

export function setupTheme() {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const button = document.getElementById('themeToggle');
  let preference;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch {
    // The toggle still works when browser storage is unavailable.
  }
  let dark = preference ? preference === 'dark' : systemTheme.matches;
  let workspace;

  const apply = () => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    button.textContent = dark ? 'Light mode' : 'Dark mode';
    button.setAttribute('aria-pressed', String(dark));
    workspace?.setTheme(dark ? darkTheme : Blockly.Themes.Classic);
  };

  button.addEventListener('click', () => {
    dark = !dark;
    preference = dark ? 'dark' : 'light';
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Keep the selection for this session.
    }
    apply();
  });
  systemTheme.addEventListener('change', (event) => {
    if (preference) return;
    dark = event.matches;
    apply();
  });
  apply();

  return {
    getBlocklyTheme: () => dark ? darkTheme : Blockly.Themes.Classic,
    attachWorkspace(value) {
      workspace = value;
      apply();
    },
  };
}
