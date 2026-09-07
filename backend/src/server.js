import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import uploadRouter from './routes/upload.js';
import chatRouter from './routes/chat.js';

const app = express();

app.use(
  cors({
    origin: config.allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', uploadRouter);
app.use('/api', chatRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Node.js Express backend running on http://0.0.0.0:${PORT}`);
});
