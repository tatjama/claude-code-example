module.exports = {
  port: process.env.PORT || 3001,
  databaseUrl: process.env.DATABASE_URL,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  voyageApiKey: process.env.VOYAGE_API_KEY,
  uploadsDir: process.env.UPLOADS_DIR || '/app/uploads',
  chunk: {
    size: 900,
    overlap: 150,
  },
  rag: {
    topK: 5,
    model: 'claude-sonnet-4-6',
  },
};
