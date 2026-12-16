// Keep pane resizing independent of Blockly and editor state.
export function setupPaneResize(blocklyDiv, resizeWorkspace) {
  const pageContainer = document.getElementById('pageContainer');
  const divider = document.getElementById('paneDivider');
  let blocksShare = 75;
  const setBlocksShare = (share) => {
    blocksShare = Math.min(85, Math.max(20, share));
    pageContainer.style.gridTemplateColumns = `minmax(0, calc((100% - 8px) * ${blocksShare / 100})) 8px minmax(0, 1fr)`;
    divider.setAttribute('aria-valuenow', String(Math.round(blocksShare)));
    divider.setAttribute('aria-valuetext', `${Math.round(blocksShare)}% blocks`);
  };
  divider.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    divider.setPointerCapture(event.pointerId);
    divider.classList.add('dragging');
    document.body.classList.add('resizing');
    event.preventDefault();
    divider.focus();
  });
  divider.addEventListener('pointermove', (event) => {
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const bounds = pageContainer.getBoundingClientRect();
    setBlocksShare(((event.clientX - bounds.left - 4) / (bounds.width - 8)) * 100);
  });
  const stopResizing = () => {
    divider.classList.remove('dragging');
    document.body.classList.remove('resizing');
  };
  divider.addEventListener('pointerup', (event) => {
    if (divider.hasPointerCapture(event.pointerId)) divider.releasePointerCapture(event.pointerId);
  });
  divider.addEventListener('lostpointercapture', stopResizing);
  divider.addEventListener('pointercancel', stopResizing);
  divider.addEventListener('keydown', (event) => {
    const shares = {ArrowLeft: blocksShare - 1, ArrowRight: blocksShare + 1, Home: 20, End: 85};
    if (!(event.key in shares)) return;
    event.preventDefault();
    setBlocksShare(shares[event.key]);
  });
  const resizeObserver = new ResizeObserver(() => {
    if (blocklyDiv.clientWidth > 0) resizeWorkspace();
  });
  resizeObserver.observe(blocklyDiv);

}

// CSS handles pane visibility so rotating back to desktop restores the split.
export function setupCompactLayout() {
  const compact = window.matchMedia('(max-width: 900px)');
  const menu = document.getElementById('menuToggle');
  const preview = document.getElementById('previewToggle');
  const toolbar = document.getElementById('toolbar');
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  for (const button of [menu, preview]) {
    button.addEventListener('click', () => {
      button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    });
  }
  document.addEventListener('pointerdown', event => {
    if (!toolbar.contains(event.target)) closeMenu();
  });
  toolbar.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  toolbar.addEventListener('click', event => {
    if (event.target.closest('button:not(#menuToggle)')) closeMenu();
  });
  compact.addEventListener('change', closeMenu);
  return compact;
}
