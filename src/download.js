import {normalizeProgramName} from './program-name.js';

const BLOCK_SIZE = 1024;
const TIMEOUT_MS = 5000;
const encoder = new TextEncoder();

function crc32(bytes) {
  let crc = 0xFFFFFFFF;

  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xEDB88320 : 0);
    }
  }

  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makePacket(cmd1, cmd2, sequence, payload = new Uint8Array()) {
  const bytes = new Uint8Array(12 + payload.length);
  const view = new DataView(bytes.buffer);

  bytes.set([0xAA, 0x55]);
  view.setUint16(2, bytes.length - 4, false);
  bytes.set([0x70, cmd1, cmd2], 4);
  view.setUint32(7, sequence, false);
  bytes.set(payload, 11);

  let checksum = 0;
  for (let i = 0; i < bytes.length - 1; i++) {
    checksum = (checksum + bytes[i]) & 0xFF;
  }
  bytes[bytes.length - 1] = checksum;

  return bytes;
}

const hex = bytes =>
  Array.from(bytes, b => b.toString(16).padStart(2, '0'))
    .join(' ')
    .toUpperCase();

/**
 * Download Python source to an Abilix SK201 via Web Serial.
 * The selected port must initially be closed.
 *
 * @param {SerialPort} port
 * @param {string} code
 * @param {string} programName
 * @param {function({percent: number, message: string}): void} onProgress
 * @returns {Promise<{name: string, bytes: number, chunks: number}>}
 */
export async function downloadToRobot(port, code, programName = 'ProgramA', onProgress = () => {}) {
  const normalizedName = normalizeProgramName(programName);
  onProgress({percent: 0, message: 'Connecting to robot…'});

  if (typeof code !== 'string' || !code.trim()) {
    throw new Error('The program is empty.');
  }
  if (code.includes('\0')) {
    throw new Error('The program contains a NUL character.');
  }

  // Blockly should provide the full source, including "import robot".
  const source = encoder.encode(code);
  const paddedLength =
    Math.ceil(source.length / BLOCK_SIZE) * BLOCK_SIZE;

  if (paddedLength > 0xFFFFFFFF) {
    throw new Error('Program exceeds the protocol length limit.');
  }

  // Padding is included in both the announced length and CRC32.
  const padded = new Uint8Array(paddedLength);
  padded.set(source);

  let reader;
  let writer;
  let opened = false;
  let receiveBuffer = new Uint8Array();

  // Serial reads may contain partial packets or several packets together.
  function extractFrame() {
    while (receiveBuffer.length >= 2) {
      let start = -1;

      for (let i = 0; i < receiveBuffer.length - 1; i++) {
        if (
          receiveBuffer[i] === 0xAA &&
          receiveBuffer[i + 1] === 0x55
        ) {
          start = i;
          break;
        }
      }

      if (start === -1) {
        receiveBuffer =
          receiveBuffer.at(-1) === 0xAA
            ? new Uint8Array([0xAA])
            : new Uint8Array();
        return null;
      }

      receiveBuffer = receiveBuffer.slice(start);

      if (receiveBuffer.length < 4) return null;

      const length =
        ((receiveBuffer[2] << 8) | receiveBuffer[3]) + 4;

      if (length < 12 || length > 4096) {
        receiveBuffer = receiveBuffer.slice(1);
        continue;
      }

      if (receiveBuffer.length < length) return null;

      const frame = receiveBuffer.slice(0, length);
      let checksum = 0;

      for (let i = 0; i < frame.length - 1; i++) {
        checksum = (checksum + frame[i]) & 0xFF;
      }

      if (checksum !== frame[frame.length - 1]) {
        receiveBuffer = receiveBuffer.slice(1);
        continue;
      }

      receiveBuffer = receiveBuffer.slice(length);
      return frame;
    }

    return null;
  }

  async function readFrame() {
    const deadline = Date.now() + TIMEOUT_MS;

    while (true) {
      const frame = extractFrame();
      if (frame) return frame;

      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error('Timed out waiting for a robot reply.');
      }

      let timer;
      let result;

      try {
        result = await Promise.race([
          reader.read(),
          new Promise((_, reject) => {
            timer = setTimeout(
              () => reject(
                new Error('Timed out waiting for a robot reply.')
              ),
              remaining
            );
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }

      if (result.done) {
        throw new Error('The robot serial connection ended.');
      }

      if (result.value?.length) {
        const combined = new Uint8Array(
          receiveBuffer.length + result.value.length
        );
        combined.set(receiveBuffer);
        combined.set(result.value, receiveBuffer.length);
        receiveBuffer = combined;
      }
    }
  }

  let sequence = 3;

  async function exchange(
    label,
    cmd1,
    cmd2,
    payload,
    replyCmd1,
    replyCmd2,
    replyPayloadLength
  ) {
    const tx = makePacket(cmd1, cmd2, sequence, payload);

    console.debug(
      `[SK201] ${label}: TX ${hex(tx.subarray(0, 32))}`,
      `(${tx.length} bytes)`
    );

    await writer.write(tx);

    let reply;
    try {
      reply = await readFrame();
    } catch (error) {
      throw new Error(`${label}: ${error.message}`);
    }

    console.debug(`[SK201] ${label}: RX ${hex(reply)}`);

    const replySequence =
      new DataView(
        reply.buffer,
        reply.byteOffset,
        reply.byteLength
      ).getUint32(7, false);

    if (
      label === 'Identify' && reply.length === 13 &&
      reply[4] === 0x70 && reply[5] === 0x0A && reply[6] === 0x02 &&
      replySequence === sequence + 1 && reply[11] === 0x09
    ) {
      throw new Error('A program is running on the robot. Stop it on the robot, then try downloading again.');
    }

    if (
      reply[4] !== 0x70 ||
      reply[5] !== replyCmd1 ||
      reply[6] !== replyCmd2 ||
      replySequence !== sequence + 1 ||
      reply.length - 12 !== replyPayloadLength
    ) {
      throw new Error(
        `${label}: unexpected robot reply: ${hex(reply)}`
      );
    }

    sequence++;
    return reply.subarray(11, reply.length - 1);
  }

  try {
    await port.open({
      baudRate: 1_000_000,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none',
      bufferSize: 16384,
    });
    opened = true;

    await port.setSignals({
      dataTerminalReady: false,
      requestToSend: false,
    });

    reader = port.readable.getReader();
    writer = port.writable.getWriter();

    const identification = await exchange(
      'Identify',
      0xB0, 0x01, undefined,
      0xB0, 0x01, 1
    );

    if (identification[0] !== 0x01) {
      throw new Error('Robot identification differs from the capture.');
    }

    await exchange(
      'Query',
      0x11, 0x06, undefined,
      0xF0, 0x06, 4
    );

    const name = encoder.encode(normalizedName);
    const metadata = new Uint8Array(10 + name.length);
    const metadataView = new DataView(metadata.buffer);

    // Unknown fields preserved from the working Scratch captures.
    metadata.set([0x03, 0x15]);
    metadataView.setUint32(2, padded.length, false);
    metadataView.setUint32(6, crc32(padded), false);
    metadata.set(name, 10);

    await exchange(
      'Upload metadata',
      0x01, 0x01, metadata,
      0xA0, 0x01, 4
    );

    const chunkCount = padded.length / BLOCK_SIZE;
    onProgress({percent: 8, message: 'Sending program…'});

    for (let index = 0; index < chunkCount; index++) {
      const chunk = padded.subarray(
        index * BLOCK_SIZE,
        (index + 1) * BLOCK_SIZE
      );

      await exchange(
        `Upload chunk ${index + 1}/${chunkCount}`,
        0x01, 0x03, chunk,
        0xA0, 0x04, 4
      );
      onProgress({percent: 8 + Math.round(((index + 1) / chunkCount) * 87),
        message: `Sending block ${index + 1} of ${chunkCount}`});
    }

    onProgress({percent: 97, message: 'Finishing transfer…'});
    await exchange(
      'Finish transfer',
      0x01, 0x04, undefined,
      0xA0, 0x03, 0
    );

    return {
      name: normalizedName,
      bytes: source.length,
      chunks: chunkCount,
    };
  } finally {
    // Cancels any pending read, including after a timeout.
    try {
      if (reader) await reader.cancel();
    } catch {
      // The device may already be disconnected.
    } finally {
      reader?.releaseLock();
      writer?.releaseLock();
    }

    if (opened) {
      try {
        await port.close();
      } catch {
        // The device may already be disconnected.
      }
    }
  }
}

