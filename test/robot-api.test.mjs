import assert from 'node:assert/strict';
import {test} from 'node:test';
import {methods, parameters, parameterHint, robotContext} from '../src/robot-api.js';

const atEnd = text => robotContext(text, text.length);

test('robot completions filter the supported API and replace whole identifiers', () => {
  assert.deepEqual(atEnd('robot.get_enc').matches, ['get_encoder']);
  assert.deepEqual(robotContext('robot.wer_around(1)', 12), {
    matches: ['WER_Around'], start: 6, end: 16,
  });
  assert.ok(!methods.includes('get_instant_incoder'));
  assert.deepEqual(parameters('get_encoder'), ['port']);
  assert.match(parameterHint('get_encoder', 'port'), /D = 4/);
  assert.deepEqual(parameters('clear'), []);
  for (const method of methods) {
    for (const name of parameters(method)) assert.ok(parameterHint(method, name), method);
  }
});

test('active argument respects nested calls, collections and strings', () => {
  assert.deepEqual(atEnd('robot.print(robot.get_encoder('), {method: 'get_encoder', index: 0});
  assert.deepEqual(atEnd('robot.set_motor_time(1, max(2, 3),\n'), {method: 'set_motor_time', index: 2});
  assert.deepEqual(atEnd('robot.print(["a,b", 2]'), {method: 'print', index: 0});
  assert.equal(atEnd('robot.clear()'), null);
  assert.equal(atEnd('# robot.'), null);
  assert.equal(atEnd('"""example\nrobot.'), null);
  assert.equal(atEnd("print('robot."), null);
});
