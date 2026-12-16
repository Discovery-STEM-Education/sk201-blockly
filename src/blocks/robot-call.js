import * as Blockly from 'blockly';
import {Order} from 'blockly/python';

// Blend the default number sockets into their command while keeping them replaceable.
Blockly.Extensions.register('robot_inline_fields', function () {
  const root = this.getSvgRoot?.();
  if (!root) return;
  root.classList.add('robotCommand');
  root.style.setProperty('--command-colour', this.getColour());
});

export function robotCall(generator, method, args) {
  generator.definitions_.import_robot = 'import robot';
  return `robot.${method}(${args.join(', ')})`;
}

function dropdown(name, labels, first) {
  const options = labels.map((label, i) => [String(label), String(i + 1)]);
  options.unshift(...options.splice(first - 1, 1));
  return {type: 'field_dropdown', name, options};
}

export const motor = (name = 'MOTOR', first = 1) =>
  dropdown(name, ['A', 'B', 'C', 'D'], first);
export const port = (name = 'PORT', first = 1) =>
  dropdown(name, Array.from({length: 12}, (_, i) => i + 1), first);
export const channel = () => dropdown('CHANNEL', [1, 2, 3, 4, 5], 3);
export const number = (name, value) => ({type: 'input_value', name, check: 'Number', value});
export const content = {type: 'input_value', name: 'CONTENT', value: ''};

// Argument order is the Python signature. Each socket has a replaceable default.
export function robotBlock(colour, method, message0, args = [], output = null) {
  const type = 'robot_' + method.toLowerCase();
  const inputs = {};
  const args0 = args.map(({value, ...arg}) => {
    if (arg.type === 'input_value') {
      inputs[arg.name] = {shadow: arg.check === 'Number'
        ? {type: 'math_number', fields: {NUM: value}}
        : {type: 'text', fields: {TEXT: value}}};
    }
    return arg;
  });
  // Break long labels between groups of inputs without adding Python arguments.
  message0 = message0.replaceAll('\n', () => ` %${args0.push({type: 'input_end_row'})} `);
  const block = {
    type, colour, message0, args0, inputsInline: true,
    extensions: ['robot_inline_fields'],
    tooltip: `robot.${method}(${args.map(arg => arg.name.toLowerCase()).join(', ')})`,
    ...(output ? {output} : {previousStatement: null, nextStatement: null}),
  };
  function generate(block, generator) {
    const values = args.map(arg => {
      if (arg.type !== 'input_value') return block.getFieldValue(arg.name);
      return generator.valueToCode(block, arg.name, Order.NONE) || JSON.stringify(arg.value);
    });
    const call = robotCall(generator, method, values);
    return output ? [call, Order.FUNCTION_CALL] : call + '\n';
  }
  return {block, inputs, forBlock: {[type]: generate}};
}
