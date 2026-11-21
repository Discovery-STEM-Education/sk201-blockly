import assert from 'node:assert/strict';
import {test} from 'node:test';
import {downloadToRobot} from '../src/download.js';

function createRobot({running = false} = {}) {
  const packets = [];
  let receive;
  let closed = false;
  const readable = new ReadableStream({start(controller) { receive = controller; }});
  const writable = new WritableStream({
    write(packet) {
      packets.push(packet.slice());
      assert.equal(packet[0], 0xAA);
      assert.equal(packet[1], 0x55);
      assert.equal(new DataView(packet.buffer).getUint16(2), packet.length - 4);
      assert.equal(packet.at(-1), packet.subarray(0, -1).reduce((sum, byte) => sum + byte, 0) & 0xFF);
      const command = `${packet[5]}:${packet[6]}`;
      const responses = {
        '176:1': [0xB0, 0x01, [1]],
        '17:6': [0xF0, 0x06, [0, 0, 0, 0]],
        '1:1': [0xA0, 0x01, [0, 0, 0, 0]],
        '1:3': [0xA0, 0x04, [0, 0, 0, 0]],
        '1:4': [0xA0, 0x03, []],
      };
      const [cmd1, cmd2, payload] = running ? [0x0A, 0x02, [9]] : responses[command];
      const reply = new Uint8Array(12 + payload.length);
      reply.set([0xAA, 0x55, 0, reply.length - 4, 0x70, cmd1, cmd2]);
      const sequence = new DataView(packet.buffer).getUint32(7);
      new DataView(reply.buffer).setUint32(7, sequence + 1);
      reply.set(payload, 11);
      reply[reply.length - 1] = reply.subarray(0, -1).reduce((sum, byte) => sum + byte, 0) & 0xFF;
      // Exercise partial headers, payloads, and resynchronization after noise.
      receive.enqueue(new Uint8Array([0, 0xAA]));
      receive.enqueue(reply.slice(0, 3));
      receive.enqueue(reply.slice(3));
    },
  });
  return {
    packets,
    get closed() { return closed; },
    port: {
      readable,
      writable,
      async open(options) { assert.equal(options.baudRate, 1_000_000); },
      async setSignals() {},
      async close() {
        assert.equal(readable.locked, false);
        assert.equal(writable.locked, false);
        closed = true;
      },
    },
  };
}

test('serial upload preserves packet order, padding, and source across chunks', async (t) => {
  t.mock.method(console, 'debug', () => {});
  const robot = createRobot();
  const source = '# ' + 'robot '.repeat(200) + '\nprint("hello")';
  const updates = [];
  const result = await downloadToRobot(robot.port, source, 'Test.py', update => updates.push(update));
  assert.deepEqual(result, {name: 'Test', bytes: new TextEncoder().encode(source).length, chunks: 2});
  assert.deepEqual(robot.packets.map(packet => [packet[5], packet[6]]), [
    [0xB0, 1], [0x11, 6], [1, 1], [1, 3], [1, 3], [1, 4],
  ]);
  const metadata = robot.packets[2];
  assert.equal(new DataView(metadata.buffer).getUint32(13), 2048);
  assert.equal(new TextDecoder().decode(metadata.subarray(21, -1)), 'Test');
  const body = new Uint8Array(2048);
  body.set(robot.packets[3].subarray(11, -1));
  body.set(robot.packets[4].subarray(11, -1), 1024);
  assert.equal(new TextDecoder().decode(body.subarray(0, result.bytes)), source);
  assert.ok(body.subarray(result.bytes).every(byte => byte === 0));
  assert.equal(robot.closed, true);
  assert.equal(updates.at(-1).percent, 97);
});

test('robot refusal releases the port and reports a running program', async (t) => {
  t.mock.method(console, 'debug', () => {});
  const robot = createRobot({running: true});
  await assert.rejects(downloadToRobot(robot.port, 'pass'), /A program is running/);
  assert.equal(robot.closed, true);
  assert.equal(robot.packets.length, 1);
});
