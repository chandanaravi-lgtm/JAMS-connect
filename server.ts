import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { attachAuth, verifyCsrfOrigin } from './server/middleware';
import { publicRouter } from './server/routes/public';
import { studentRouter } from './server/routes/student';
import { lecturerRouter } from './server/routes/lecturer';
import { adminRouter } from './server/routes/admin';
import { getDb } from './server/store';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  // Initialize database seed on boot
  getDb();

  app.set('trust proxy', true);
  app.use(express.json({ limit: '6mb' }));
  app.use(cookieParser());
  app.use(attachAuth);
  app.use(verifyCsrfOrigin);

  app.use('/api/v1', publicRouter);
  app.use('/api/v1', studentRouter);
  app.use('/api/v1', lecturerRouter);
  app.use('/api/v1', adminRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JAMS Connect running at http://localhost:${PORT}`);
  });
}

startServer();
