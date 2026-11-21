import {normalizeProgramName} from './program-name.js';
import {downloadToRobot} from './download.js';

export const CH340_FILTERS = [
  {usbVendorId: 0x1a86, usbProductId: 0x7523},
  {usbVendorId: 0x1a86, usbProductId: 0x5523},
];
let selectedPort = null;
export const getRobotPort = () => selectedPort;

export function setupRobotSerial(getCode) {
  const selectButton = document.getElementById('selectRobotPort');
  const downloadButton = document.getElementById('downloadRobot');
  const status = document.getElementById('robotPortStatus');
  const downloadStatus = document.getElementById('downloadStatus');
  const dot = document.getElementById('connectionDot');
  const nameInput = document.getElementById('programName');
  const overlay = document.getElementById('downloadOverlay');
  const title = document.getElementById('transferTitle');
  const message = document.getElementById('transferMessage');
  const progress = document.getElementById('transferProgress');
  const percent = document.getElementById('transferPercent');
  const close = document.getElementById('closeTransfer');
  const icon = document.getElementById('transferIcon');
  let transferring = false;
  selectButton.textContent = 'Change port';
  selectButton.disabled = !selectedPort;
  close.addEventListener('click', () => overlay.close());
  overlay.addEventListener('cancel', (event) => {
    if (transferring) event.preventDefault();
  });
  if (!window.isSecureContext || !('serial' in navigator)) {
    selectButton.disabled = true;
    downloadButton.disabled = true;
    const reason = !window.isSecureContext
      ? 'Robot download requires HTTPS when accessing this app remotely. Open the HTTPS address.'
      : 'This browser does not support robot downloads. Open this page in desktop Chrome or Edge.';
    status.textContent = reason;
    downloadButton.title = reason;
    selectButton.title = reason;
    return;
  }
  const selectPort = async () => {
    selectedPort = await navigator.serial.requestPort({filters: CH340_FILTERS});
    const info = selectedPort.getInfo();
    const hex = (id) => id?.toString(16).padStart(4, '0').toUpperCase() ?? 'Unknown';
    status.textContent = `Robot selected · ${hex(info.usbVendorId)}:${hex(info.usbProductId)}`;
    dot.classList.add('selected');
    return selectedPort;
  };
  const busy = (value) => {
    selectButton.disabled = value || !selectedPort;
    downloadButton.disabled = value;
  };
  const showError = (error) => {
    downloadStatus.textContent = error.name === 'NotFoundError'
      ? 'Port selection cancelled'
      : `Robot error: ${error.message}`;
  };
  selectButton.addEventListener('click', async () => {
    busy(true);
    try {
      await selectPort();
      downloadStatus.textContent = 'Ready when you are';
    } catch (error) {
      showError(error);
    } finally {
      busy(false);
    }
  });
  downloadButton.addEventListener('click', async () => {
    let name;
    try {
      name = normalizeProgramName(nameInput.value);
      nameInput.value = name;
      nameInput.dispatchEvent(new Event('change'));
    } catch (error) {
      downloadStatus.textContent = error.message;
      nameInput.focus();
      return;
    }
    const code = getCode();
    if (!code.trim() || code.split('\n').every(line => !line.trim() || line.trim().startsWith('#'))) {
      downloadStatus.textContent = 'Add a program before downloading';
      return;
    }
    busy(true);
    try {
      const port = selectedPort || await selectPort();
      transferring = true;
      title.textContent = 'Downloading program';
      document.getElementById('transferName').textContent = name;
      icon.textContent = '↓';
      overlay.classList.remove('transfer-error', 'transfer-success');
      close.hidden = true;
      progress.value = 0;
      percent.textContent = '0%';
      message.textContent = 'Connecting to robot…';
      overlay.showModal();
      downloadStatus.textContent = 'Preparing download…';
      await downloadToRobot(port, code, name, (update) => {
        progress.value = update.percent;
        percent.textContent = `${update.percent}%`;
        message.textContent = update.message;
      });
      progress.value = 100;
      percent.textContent = '100%';
      title.textContent = 'Download complete';
      icon.textContent = '✓';
      overlay.classList.add('transfer-success');
      message.textContent = 'Your program is ready on the robot.';
      downloadStatus.textContent = `${name} downloaded successfully`;
    } catch (error) {
      showError(error);
      if (overlay.open) {
        title.textContent = 'Download failed';
        message.textContent = error.message;
        icon.textContent = '!';
        overlay.classList.add('transfer-error');
      }
    } finally {
      transferring = false;
      close.hidden = false;
      busy(false);
    }
  });
  navigator.serial.addEventListener('disconnect', (event) => {
    if (event.target !== selectedPort) return;
    selectedPort = null;
    status.textContent = 'Robot disconnected';
    dot.classList.remove('selected');
    selectButton.disabled = true;
  });
}

