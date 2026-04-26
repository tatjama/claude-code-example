const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { extractText, chunkText } = require('../services/pdfService');
const { embedBatch } = require('../services/embeddingService');
const config = require('../config');

const router = express.Router();

if (!fs.existsSync(config.uploadsDir)) {
  fs.mkdirSync(config.uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: config.uploadsDir,
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  },
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.post('/', upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const { text, pageCount } = await extractText(file.path);
    const chunks = chunkText(text);

    const docResult = await db.query(
      `INSERT INTO documents (filename, original_name, file_size, page_count)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [file.filename, file.originalname, file.size, pageCount]
    );
    const documentId = docResult.rows[0].id;

    const embeddings = await embedBatch(chunks);

    const insertValues = chunks
      .map((_, i) => `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4}::vector)`)
      .join(', ');

    const insertParams = chunks.flatMap((chunk, i) => [
      documentId,
      i,
      chunk,
      `[${embeddings[i].join(',')}]`,
    ]);

    await db.query(
      `INSERT INTO document_chunks (document_id, chunk_index, content, embedding)
       VALUES ${insertValues}`,
      insertParams
    );

    res.status(201).json({
      id: documentId,
      name: file.originalname,
      pageCount,
      chunkCount: chunks.length,
    });
  } catch (err) {
    fs.unlink(file.path, () => {});
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT d.id, d.original_name AS name, d.file_size, d.page_count,
              d.created_at, COUNT(dc.id)::int AS chunk_count
       FROM documents d
       LEFT JOIN document_chunks dc ON dc.document_id = d.id
       GROUP BY d.id
       ORDER BY d.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM documents WHERE id = $1 RETURNING filename',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const filePath = path.join(config.uploadsDir, result.rows[0].filename);
    fs.unlink(filePath, () => {});
    res.json({ success: true });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
