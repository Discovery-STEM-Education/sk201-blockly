export function normalizeProgramName(value) {
  const name = String(value).trim().replace(/(?:\.py)+$/i, '').trim();
  if (!name) throw new Error('Enter a program name.');
  if (/[\x00-\x1f\x7f/\\]/.test(name)) throw new Error('Program names cannot contain slashes or control characters.');
  return name;
}
