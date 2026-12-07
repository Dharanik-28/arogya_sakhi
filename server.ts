import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { env } from './backend/src/config/env.ts';
import { createApiApp } from './backend/src/server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = createApiApp();
  const port = env.port || 3000;
  const distDir = path.resolve(__dirname, 'dist');

  if (env.nodeEnv === 'production') {
    const indexPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      throw new Error(`Production frontend build not found: ${indexPath}`);
    }

    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (path.extname(req.path)) {
        res.status(404).type('text/plain').send(`Static asset not found: ${req.path}`);
        return;
      }
      res.sendFile(indexPath);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Arogya Sakhi full-stack server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Arogya Sakhi server:', err);
  process.exit(1);
});
