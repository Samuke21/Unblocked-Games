import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

async function startServer() {
  const app = express();
  const publicDir = path.join(__dirname, 'public');
  const distDir = path.join(__dirname, 'dist');
  const srcAssetsDir = path.join(__dirname, 'src', 'assets');

  if (!isProduction) {
    // Serve public assets directly so newly added files (e.g. favicon, games, JSON) never 404
    app.use(express.static(publicDir));

    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      try {
        const indexPath = path.join(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    app.use(express.static(distDir));
    app.use(express.static(publicDir));
    app.use('/src/assets', express.static(srcAssetsDir));

    const distIndex = path.join(distDir, 'index.html');
    const rootIndex = path.join(__dirname, 'index.html');
    const entryHtml = fs.existsSync(distIndex) ? distIndex : rootIndex;

    app.get('/', (_req, res) => {
      res.sendFile(entryHtml);
    });

    app.get('/index.html', (_req, res) => {
      res.sendFile(entryHtml);
    });

    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(entryHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
