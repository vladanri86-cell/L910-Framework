const fs = require('fs/promises');
const path = require('path');

async function readItems(fileName, key) {
  const filePath = path.join(__dirname, '..', 'data', fileName);
  const content = await fs.readFile(filePath, 'utf8');
  return JSON.parse(content)[key] || [];
}

async function writeItems(fileName, key, items) {
  const filePath = path.join(__dirname, '..', 'data', fileName);
  const content = JSON.stringify({ [key]: items }, null, 2);
  await fs.writeFile(filePath, content, 'utf8');
}

module.exports = { readItems, writeItems };
