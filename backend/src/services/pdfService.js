const pdfParse = require('pdf-parse');
const fs = require('fs');
const config = require('../config');

async function extractText(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return { text: data.text, pageCount: data.numpages };
}

function chunkText(text) {
  const { size, overlap } = config.chunk;
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + size, text.length);
    const chunk = text.slice(start, end).trim();

    if (chunk.length > 50) {
      chunks.push(chunk);
    }

    if (end === text.length) break;
    start += size - overlap;
  }

  return chunks;
}

module.exports = { extractText, chunkText };
