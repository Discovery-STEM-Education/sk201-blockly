import {isProgramRoot} from './blocks/main.js';

export const PROGRAM_ENTRY = 'main()#program entry';

// Wrap only executable statements before Blockly adds module-level definitions.
export function generateProgram(generator, workspace) {
  const finish = generator.finish;
  const blockToCode = generator.blockToCode;
  generator.blockToCode = function (block, ...args) {
    if (block && !isProgramRoot(block.getRootBlock())) return '';
    return blockToCode.call(this, block, ...args);
  };
  generator.finish = function (code) {
    // Procedures use these module variables, so assignments in main must too.
    const variables = (this.definitions_.variables || '')
      .split('\n')
      .map(line => line.match(/^([A-Za-z_][A-Za-z_0-9]*) = /)?.[1])
      .filter(Boolean);
    const globals = variables.length ? `global ${variables.join(', ')}\n` : '';
    return finish.call(this, wrapProgram(globals + code));
  };
  try {
    return generator.workspaceToCode(workspace);
  } finally {
    generator.finish = finish;
    generator.blockToCode = blockToCode;
  }
}

// Blockly emits a module; put its statements inside the robot entry function.
export function wrapProgram(source) {
  const body = source.replace(/\r\n?/g, '\n').trimEnd();
  const indented = body.split('\n').map(line => line ? `    ${line}` : '').join('\n');
  const hasStatement = body.split('\n').some(line => line.trim() && !line.trim().startsWith('#'));
  return `def main():\n${indented}${hasStatement ? '' : '\n    pass'}\n\n${PROGRAM_ENTRY}`;
}

// Existing Python programs keep their own structure; normalize their final call.
export function prepareProgram(source) {
  let code = source.replace(/\r\n?/g, '\n').trimEnd();
  code = code.replace(/(?:^|\n)main\(\)\s*(?:#[^\n]*)?$/, '').trimEnd();
  if (!/^def main\(\s*\)\s*(?:->[^:\n]+)?\s*:/m.test(code)) {
    return wrapProgram(code);
  }
  return `${code}\n\n${PROGRAM_ENTRY}`;
}
