const fs = require('fs');
const path = require('path');
const { Blob, FormData } = globalThis;

const filePath = path.join(__dirname, 'temp.png');
const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAIAAeIhvAAAAAElFTkSuQmCC';
fs.writeFileSync(filePath, Buffer.from(base64, 'base64'));

const form = new FormData();
form.append('tableName', 'organizations');
form.append('columnName', 'logo');
form.append('recordId', '1');
form.append('filename', 'temp.png');
form.append('file', new Blob([fs.readFileSync(filePath)], { type: 'image/png' }), 'temp.png');

fetch('http://localhost:3040/api/common/upload', { method: 'POST', body: form })
  .then(async (res) => {
    const text = await res.text();
    console.log('status', res.status);
    console.log(text);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
