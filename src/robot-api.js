// Use the parameter names from the supplied Python API, including its spellings.
const signatures = {
  get_encoder: 'port',
  reset_encoder: 'port',
  set_motor: 'port speed',
  set_motor_time: 'port speed time',
  set_motor_encoder: 'port speed encode',
  set_double_motor_time: 'port1 speed1 port2 speed2 time',
  set_double_motor_encoder: 'port1 speed1 port2 speed2 port3 encoder',
  WER_InitRobot: 'l_port l_power r_port r_power sensor_port',
  WER_InitRobot_5: 'l_port l_power r_port r_power s1 s2 s3 s4 s5',
  WER_Set_GrayscaleSensor: '',
  WER_LineWay_C: 'speed junction time',
  WER_AdvancedWay_T: 'speed time',
  WER_AdvancedWay_E: 'speed enc_port encode',
  WER_AdvancedWay_K: 'speed',
  WER_Around: 'l_speed r_speed deviation',
  WER_SetMotor_T: 'l_speed r_speed time',
  WER_SetMotor_E: 'l_speed r_speed enc_port encode',
  WER_SetMotor_K: 'l_speed r_speed',
  get_channel_gray: 'port sensor',
  get_mic: '',
  set_do: 'port value',
  smart_led: 'port model cyle red green blue',
  clear: '',
  print: 'content',
  reset_timer: 'time',
  get_timer_ms: 'time',
  set_ee: 'address value',
  get_ee: 'address',
  check_key: 'key',
  beep: 'frequency time',
  sleep: 'time',
};
for (const sensor of ['gray', 'touch', 'ultra_sonic', 'flame', 'temperature', 'magnet',
  'light', 'humidity', 'infrared', 'angle', 'color', 'ai']) {
  signatures['get_' + sensor] = 'port';
}

export const methods = Object.keys(signatures);

export function parameters(method) {
  return signatures[method] ? signatures[method].split(' ') : [];
}

export function parameterHint(method, name) {
  if (!name) return 'No arguments needed.';
  if (name === 'sensor') return 'Grayscale channel 1–5, from left to right.';
  if (name === 'sensor_port' || /^s[1-5]$/.test(name)) return 'Grayscale sensor port 1–12.';
  if (name.includes('port')) {
    if (method.includes('motor') || method.includes('encoder') || method.startsWith('WER_')) {
      return 'Motor port · A = 1, B = 2, C = 3, D = 4.';
    }
    return 'Device port 1–12.';
  }
  if (name.includes('power')) return 'Motor power factor from −1 to 1.';
  if (name.includes('speed')) return 'Motor speed. Use 0 to stop this motor.';
  if (name === 'time' && method.includes('timer')) return 'Timer identifier. Use the same value to reset and read.';
  if (name === 'time' && method === 'WER_LineWay_C') return 'Seconds to continue after reaching the intersection.';
  if (name === 'time') return 'Duration in seconds.';
  return ({
    deviation: 'Provisional codes · center 15, left 1, right 5. Verify on hardware.',
    junction: 'Intersection · left 1, right 5, T 15.',
    encode: 'Target encoder count.',
    encoder: 'Target encoder count.',
    frequency: 'Tone frequency in Hz.',
    address: 'Memory address to read or write.',
    content: 'Text or a value to display.',
    value: 'Value to write.',
    key: 'Key number to check.',
    model: 'LED mode.',
    cyle: 'LED cycle.',
    red: 'Red component.', green: 'Green component.', blue: 'Blue component.',
  })[name];
}

// Scan up to the caret. Nested calls and collections own their commas.
export function robotContext(source, caret) {
  const before = source.slice(0, caret);
  const stack = [];
  let quote = '';
  for (let i = 0; i < before.length; i++) {
    const ch = before[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (before.startsWith(quote, i)) {
        i += quote.length - 1;
        quote = '';
      } else if (ch === '\n' && quote.length === 1) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = before.startsWith(ch.repeat(3), i) ? ch.repeat(3) : ch;
      i += quote.length - 1;
    } else if (ch === '#') {
      i = before.indexOf('\n', i);
      if (i < 0) return null;
    } else if ('([{'.includes(ch)) {
      const method = ch === '(' && before.slice(Math.max(0, i - 80), i).match(/\brobot\.(\w+)\s*$/)?.[1];
      stack.push({method, index: 0});
    } else if (')]}'.includes(ch)) stack.pop();
    else if (ch === ',' && stack.length) stack.at(-1).index++;
  }
  if (quote) return null;
  const prefix = before.match(/\brobot\.(\w*)$/)?.[1];
  if (prefix !== undefined) {
    const matches = methods.filter(name => name.toLowerCase().startsWith(prefix.toLowerCase()));
    const end = caret + source.slice(caret).match(/^\w*/)[0].length;
    return {matches, start: caret - prefix.length, end};
  }
  return stack.reverse().find(call => methods.includes(call.method)) || null;
}
