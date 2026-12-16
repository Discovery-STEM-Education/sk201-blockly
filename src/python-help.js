import {robotContext, parameters, parameterHint} from './robot-api.js';

export function setupPythonHelp() {
  const editor = document.getElementById('pythonEditor');
  const panel = document.getElementById('pythonHelp');
  const toggle = document.getElementById('helpToggle');
  const signature = document.getElementById('signature');
  const hint = document.getElementById('parameterHint');
  const list = document.getElementById('completions');
  let context;
  let selected = 0;
  let previous;

  function describe(method, index) {
    const args = parameters(method);
    signature.textContent = 'robot.' + method + '(';
    args.forEach((arg, i) => {
      if (i) signature.append(', ');
      const label = document.createElement(i === index ? 'mark' : 'span');
      label.textContent = arg;
      signature.append(label);
    });
    signature.append(')');
    hint.textContent = index >= args.length && args.length
      ? 'No more positional parameters.'
      : parameterHint(method, args[index]);
  }

  function select(index) {
    list.children[selected]?.removeAttribute('aria-current');
    selected = index;
    const button = list.children[index];
    button.setAttribute('aria-current', 'true');
    button.scrollIntoView({block: 'nearest'});
    describe(context.matches[index], 0);
  }

  function complete(method) {
    const {start, end} = context;
    const existing = editor.value.slice(end).match(/^([ \t]*\()/);
    const caret = start + method.length + (existing ? existing[0].length : parameters(method).length ? 1 : 2);
    editor.focus();
    editor.setRangeText(method + (existing ? '' : '()'), start, end, 'end');
    editor.setSelectionRange(caret, caret);
    editor.dispatchEvent(new Event('input', {bubbles: true}));
  }

  function update() {
    const {value, selectionStart, selectionEnd} = editor;
    if (panel.hidden || (previous?.value === value && previous.start === selectionStart &&
        previous.end === selectionEnd)) return;
    previous = {value, start: selectionStart, end: selectionEnd};
    context = selectionStart === selectionEnd ? robotContext(value, selectionStart) : null;
    list.replaceChildren();
    if (context?.method) {
      describe(context.method, context.index);
      return;
    }
    if (!context?.matches.length) {
      signature.textContent = context ? 'No matching robot method' : 'import robot';
      hint.textContent = 'Type robot. to see commands, or place the cursor inside a call to see its parameters.';
      return;
    }
    for (const method of context.matches) {
      const button = document.createElement('button');
      button.textContent = method;
      button.addEventListener('mousedown', event => event.preventDefault());
      button.addEventListener('click', () => complete(method));
      list.append(button);
    }
    list.scrollTop = 0;
    select(0);
  }

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    previous = null;
    update();
  });
  for (const event of ['input', 'focus', 'selectionchange', 'click', 'keyup']) {
    editor.addEventListener(event, update);
  }
  editor.addEventListener('keydown', event => {
    if (panel.hidden || event.isComposing || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
    const count = context?.matches?.length;
    if (!count) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      select((selected + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
    } else if (event.key === 'Tab' || event.key === 'Enter') {
      event.preventDefault();
      complete(context.matches[selected]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      list.replaceChildren();
      context = null;
      signature.textContent = 'Suggestions dismissed';
      hint.textContent = 'Keep typing to see matches.';
    }
  });
}
