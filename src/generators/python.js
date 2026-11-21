/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {Order, pythonGenerator} from 'blockly/python';
import {MAIN_BLOCK} from '../blocks/main.js';

// Export custom generators without registering them with Blockly.
export const forBlock = Object.create(null);

// Keep standard generators for operations that do not need numbers.Number.
const standardMathOnList = pythonGenerator.forBlock['math_on_list'];
const standardNumberProperty = pythonGenerator.forBlock['math_number_property'];

forBlock['math_change'] = function (block, generator) {
  const variable = generator.getVariableName(block.getFieldValue('VAR'));
  const delta = generator.valueToCode(block, 'DELTA', Order.ADDITIVE) || '0';
  return `${variable} = (${variable} if isinstance(${variable}, (int, float)) else 0) + ${delta}\n`;
};

forBlock['math_on_list'] = function (block, generator) {
  const operation = block.getFieldValue('OP');
  if (operation !== 'AVERAGE' && operation !== 'MEDIAN') {
    return standardMathOnList(block, generator);
  }
  const list = generator.valueToCode(block, 'LIST', Order.NONE) || '[]';
  const calculation = operation === 'AVERAGE'
    ? '  return float(sum(values)) / len(values)'
    : `  values = sorted(values)
  middle = len(values) // 2
  if len(values) % 2 == 0:
    return (values[middle - 1] + values[middle]) / 2.0
  return values[middle]`;
  const helper = generator.provideFunction_(
    operation === 'AVERAGE' ? 'math_mean' : 'math_median',
    `def ${generator.FUNCTION_NAME_PLACEHOLDER_}(items):
  values = [item for item in items if isinstance(item, (int, float))]
  if not values:
    return None
${calculation}`,
  );
  return [`${helper}(${list})`, Order.FUNCTION_CALL];
};

forBlock['math_number_property'] = function (block, generator) {
  if (block.getFieldValue('PROPERTY') !== 'PRIME') {
    return standardNumberProperty(block, generator);
  }
  const value = generator.valueToCode(block, 'NUMBER_TO_CHECK', Order.NONE) || '0';
  const helper = generator.provideFunction_(
    'math_isPrime',
    `def ${generator.FUNCTION_NAME_PLACEHOLDER_}(n):
  if not isinstance(n, (int, float)):
    try:
      n = float(n)
    except:
      return False
  if n == 2 or n == 3:
    return True
  if n <= 1 or n % 1 != 0 or n % 2 == 0 or n % 3 == 0:
    return False
  divisor = 5
  while divisor * divisor <= n:
    if n % divisor == 0 or n % (divisor + 2) == 0:
      return False
    divisor += 6
  return True`,
  );
  return [`${helper}(${value})`, Order.FUNCTION_CALL];
};

forBlock[MAIN_BLOCK] = function (block, generator) {
  const body = generator.statementToCode(block, 'BODY');
  return body.split('\n').map(line => line.startsWith(generator.INDENT)
    ? line.slice(generator.INDENT.length) : line).join('\n');
};

