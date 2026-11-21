// Returns false if the user cancels the Save As dialog.
export async function saveFile(content, python = false) {
  const name = python ? 'main.py' : 'robot.sk201';
  const type = python ? 'text/x-python' : 'application/json';
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{
          description: python ? 'Python program' : 'SK201 robot project',
          accept: {[type]: [python ? '.py' : '.sk201']},
        }],
      });
      const writable = await handle.createWritable();
      try {
        await writable.write(content);
        await writable.close();
      } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
      }
      return true;
    } catch (error) {
      if (error.name === 'AbortError') return false;
      throw error;
    }
  }
  // Other browsers use their normal download flow.
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
