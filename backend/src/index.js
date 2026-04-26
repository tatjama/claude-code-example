const express = require('express');
const cors = require('cors');
const config = require('./config');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/documents', require('./routes/documents'));
app.use('/api/chat', require('./routes/chat'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`Backend running on port ${config.port}`);
});
