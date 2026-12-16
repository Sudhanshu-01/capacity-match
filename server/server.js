require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/options', require('./routes/options'));
app.use('/api/manufacturers', require('./routes/manufacturers'));
app.use('/api/requirements', require('./routes/requirements'));
app.use('/api/requests', require('./routes/requests'));

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError')
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid ID or value' });
  if (err.code === 11000) return res.status(409).json({ message: 'That record already exists' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 5000;
connectDB().then(() => app.listen(PORT, () => console.log(`Server on :${PORT}`)));
