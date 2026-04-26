const express = require('express');
const { randomUUID } = require('crypto');
const db = require('../db');
const { chat } = require('../services/chatService');

const router = express.Router();

router.post('/sessions', async (req, res) => {
  try {
    const id = randomUUID();
    const title = req.body.title || 'New chat';
    await db.query(
      'INSERT INTO chat_sessions (id, title) VALUES ($1, $2)',
      [id, title]
    );
    res.status(201).json({ id, title });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT s.id, s.title, s.created_at,
              COUNT(m.id)::int AS message_count
       FROM chat_sessions s
       LEFT JOIN chat_messages m ON m.session_id = s.id
       GROUP BY s.id
       ORDER BY s.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions/:id/messages', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, role, content, created_at
       FROM chat_messages
       WHERE session_id = $1
       ORDER BY created_at ASC`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sessions/:id/messages', async (req, res) => {
  const { question } = req.body;
  if (!question?.trim()) {
    return res.status(400).json({ error: 'Question is required' });
  }
  try {
    const result = await chat(req.params.id, question.trim());
    res.json(result);
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/sessions/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM chat_sessions WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
