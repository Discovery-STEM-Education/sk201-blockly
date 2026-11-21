const STORAGE_KEY = 'sk201-preview-zoom';
const MIN_ZOOM = 50;
const MAX_ZOOM = 200;

export function setupPreviewZoom() {
  const preview = document.getElementById('generatedCode');
  const out = document.getElementById('previewZoomOut');
  const reset = document.getElementById('previewZoomReset');
  const increase = document.getElementById('previewZoomIn');
  let zoom = 100;

  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isFinite(saved) && saved >= MIN_ZOOM && saved <= MAX_ZOOM) zoom = saved;
  } catch {
    // Zoom remains available when local storage is blocked.
  }

  const update = () => {
    preview.style.fontSize = `${12 * zoom / 100}px`;
    reset.textContent = `${zoom}%`;
    out.disabled = zoom <= MIN_ZOOM;
    increase.disabled = zoom >= MAX_ZOOM;
  };

  const setZoom = (value) => {
    zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    update();
    try {
      localStorage.setItem(STORAGE_KEY, String(zoom));
    } catch {
      // Keep the zoom setting for this session.
    }
  };

  out.addEventListener('click', () => setZoom(zoom - 10));
  increase.addEventListener('click', () => setZoom(zoom + 10));
  reset.addEventListener('click', () => setZoom(100));
  update();
}
