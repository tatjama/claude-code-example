const Anthropic = require('@anthropic-ai/sdk');
const db = require('../db');
const { embedOne } = require('./embeddingService');
const config = require('../config');

const client = new Anthropic({ apiKey: config.anthropicApiKey });

const SYSTEM_PROMPT = `You are an expert assistant for analyzing business documents — reports and contracts.
Answer questions accurately and concisely based solely on the provided document excerpts.
If the answer is not found in the excerpts, say so clearly.
When relevant, cite which document the information comes from.
Respond in the same language the user uses.`;

async function findRelevantChunks(questionEmbedding, topK) {
  // pgvector cosine similarity search
  const vectorLiteral = `[${questionEmbedding.join(',')}]`;
  const result = await db.query(
    `SELECT dc.content, dc.chunk_index, d.original_name,
            1 - (dc.embedding <=> $1::vector) AS similarity
     FROM document_chunks dc
     JOIN documents d ON d.id = dc.document_id
     WHERE dc.embedding IS NOT NULL
     ORDER BY dc.embedding <=> $1::vector
     LIMIT $2`,
    [vectorLiteral, topK]
  );
  return result.rows;
}

async function buildContext(chunks) {
  return chunks
    .map(
      (c, i) =>
        `[Excerpt ${i + 1} from "${c.original_name}"]:\n${c.content}`
    )
    .join('\n\n---\n\n');
}

async function getSessionMessages(sessionId) {
  const result = await db.query(
    `SELECT role, content FROM chat_messages
     WHERE session_id = $1
     ORDER BY created_at ASC`,
    [sessionId]
  );
  return result.rows;
}

async function saveMessage(sessionId, role, content) {
  await db.query(
    `INSERT INTO chat_messages (session_id, role, content) VALUES ($1, $2, $3)`,
    [sessionId, role, content]
  );
}

async function ensureSession(sessionId) {
  const existing = await db.query(
    'SELECT id FROM chat_sessions WHERE id = $1',
    [sessionId]
  );
  if (existing.rows.length === 0) {
    await db.query(
      'INSERT INTO chat_sessions (id) VALUES ($1)',
      [sessionId]
    );
  }
}

async function chat(sessionId, question) {
  await ensureSession(sessionId);

  const questionEmbedding = await embedOne(question);
  const chunks = await findRelevantChunks(questionEmbedding, config.rag.topK);
  const context = await buildContext(chunks);

  const history = await getSessionMessages(sessionId);
  await saveMessage(sessionId, 'user', question);

  const messages = [
    ...history,
    {
      role: 'user',
      content: chunks.length > 0
        ? `Document excerpts:\n\n${context}\n\n---\n\nQuestion: ${question}`
        : question,
    },
  ];

  const response = await client.messages.create({
    model: config.rag.model,
    max_tokens: 1024,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        // Cache the static system prompt — saves tokens on every turn
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages,
  });

  const answer = response.content[0].text;
  await saveMessage(sessionId, 'assistant', answer);

  return {
    answer,
    sources: chunks.map((c) => ({
      document: c.original_name,
      similarity: Math.round(c.similarity * 100),
    })),
  };
}

module.exports = { chat };
