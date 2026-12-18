const fs = require('node:fs/promises');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'contacts.json');

let writeQueue = Promise.resolve();

async function readAll() {
  let text;
  try {
    text = await fs.readFile(DATA_FILE, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
    await writeAll([]);
    return [];
  }

  const records = JSON.parse(text);
  if (!Array.isArray(records)) {
    throw new Error(`${DATA_FILE} must contain a JSON array`);
  }
  return records;
}

async function writeAll(records) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
}

// Runs read -> change -> write one at a time, so two requests that arrive
// together cannot overwrite each other's changes.
function update(change) {
  const run = writeQueue.then(async () => {
    const records = await readAll();
    const result = await change(records);
    await writeAll(records);
    return result;
  });
  writeQueue = run.catch(() => {});
  return run;
}

module.exports = { readAll, writeAll, update };
