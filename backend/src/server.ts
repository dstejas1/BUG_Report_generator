import express from 'express';
import cors from 'cors';
import path from 'path';
import { settingsRouter } from './routes/settings';
import { analyzeRouter } from './routes/analyze';
import { testRouter } from './routes/test';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api', settingsRouter);
app.use('/api', analyzeRouter);
app.use('/api', testRouter);

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`🚀 Bug Report Enhancer backend running on http://localhost:${PORT}`);
});

export default app;
