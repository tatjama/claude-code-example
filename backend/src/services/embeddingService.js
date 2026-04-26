const config = require('../config');

const VOYAGE_URL = 'https://api.voyageai.com/v1/embeddings';
const MODEL = 'voyage-3-lite'; // 512 dimensions

async function embed(inputs) {
  const res = await fetch(VOYAGE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.voyageApiKey}`,
    },
    body: JSON.stringify({ input: inputs, model: MODEL }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Voyage API error: ${err}`);
  }

  const json = await res.json();
  return json.data.map((d) => d.embedding);
}

async function embedOne(text) {
  const [embedding] = await embed([text]);
  return embedding;
}

// Voyage allows max 128 texts per request
async function embedBatch(texts) {
  const batchSize = 128;
  const results = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const embeddings = await embed(batch);
    results.push(...embeddings);
  }
  return results;
}

module.exports = { embedOne, embedBatch };
