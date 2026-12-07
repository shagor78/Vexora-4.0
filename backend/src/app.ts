import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createServer as createViteServer } from 'vite';
import { eq } from 'drizzle-orm';
import { db } from '../../database/index.ts';
import { uploadedAssets } from '../../database/schema/index.ts';
import { ensureSeeded } from '../../database/seeds/seed.ts';
import {
  ALLOWED_CORS_ORIGINS,
  FRONTEND_ASSETS_IMAGES_DIR,
  FRONTEND_PUBLIC_DIR,
  FRONTEND_ROOT,
  IS_STANDALONE_API,
  UPLOADS_DIR,
  WORKSPACE_ROOT,
} from './config/env.ts';
import { handleHealthCheck } from './controllers/healthController.ts';
import adminRoutes from './routes/adminRoutes.ts';
import authRoutes from './routes/authRoutes.ts';
import publicRoutes from './routes/publicRoutes.ts';
import streamRoutes from './routes/streamRoutes.ts';
import userRoutes from './routes/userRoutes.ts';

export async function createApp(options?: { mountFrontend?: boolean }) {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (ALLOWED_CORS_ORIGINS.includes(origin) || origin.endsWith('.aistudio.google.com')) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );

  // Compress buffered JSON / text / playlist API responses >= 1KB when client supports gzip
  app.use('/api', (req, res, next) => {
    const accept = String(req.headers['accept-encoding'] || '');
    if (
      req.method === 'HEAD' ||
      !accept.includes('gzip') ||
      req.path.includes('/events') ||
      req.path.startsWith('/media-proxy') ||
      req.path.includes('/asset/')
    ) {
      return next();
    }

    const origSend = res.send.bind(res);
    res.send = ((body?: any) => {
      if (
        res.headersSent ||
        res.getHeader('Content-Encoding') ||
        res.statusCode === 204 ||
        res.statusCode === 304 ||
        body === undefined ||
        body === null
      ) {
        return origSend(body);
      }

      const ct = String(res.getHeader('Content-Type') || '').toLowerCase();
      const isCompressibleType =
        !ct ||
        ct.includes('application/json') ||
        ct.includes('text/') ||
        ct.includes('mpegurl') ||
        ct.includes('javascript');
      if (!isCompressibleType) {
        return origSend(body);
      }

      const buf = Buffer.isBuffer(body)
        ? body
        : typeof body === 'string'
        ? Buffer.from(body, 'utf8')
        : null;
      if (!buf || buf.length < 1024) {
        return origSend(body);
      }

      try {
        const gz = zlib.gzipSync(buf, { level: 1 });
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.removeHeader('Content-Length');
        return origSend(gz);
      } catch {
        return origSend(body);
      }
    }) as any;

    next();
  });

  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Serve backend uploads & storefront cinema artwork consistently in dev, split mode & prod
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));
  app.get('/uploads/:filename', async (req, res) => {
    try {
      const filename = path.basename(String(req.params.filename || ''));
      if (!filename) return res.status(404).end();
      const [asset] = await db
        .select()
        .from(uploadedAssets)
        .where(eq(uploadedAssets.filename, filename));
      if (!asset || !asset.dataBase64) {
        return res.status(404).json({ error: 'Uploaded file not found' });
      }
      const buf = Buffer.from(asset.dataBase64, 'base64');
      try {
        if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
      } catch {
        // Ignore disk cache write errors and serve directly from buffer
      }
      res.setHeader('Content-Type', asset.mimeType || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    } catch {
      return res.status(404).end();
    }
  });
  app.use('/uploads', (_req, res) => res.status(404).end());

  if (fs.existsSync(FRONTEND_ASSETS_IMAGES_DIR)) {
    app.use('/src/assets/images', express.static(FRONTEND_ASSETS_IMAGES_DIR));
  }
  app.use('/src/assets/images', (_req, res) => res.status(404).end());

  if (fs.existsSync(path.join(FRONTEND_PUBLIC_DIR, 'assets'))) {
    app.use('/assets', express.static(path.join(FRONTEND_PUBLIC_DIR, 'assets')));
  }
  const workspaceAssetsDir = path.resolve(WORKSPACE_ROOT, 'public', 'assets');
  if (fs.existsSync(workspaceAssetsDir)) {
    app.use('/assets', express.static(workspaceAssetsDir));
  }
  app.use('/assets', (_req, res) => res.status(404).end());
  for (const favName of ['favicon.ico', 'favicon.png']) {
    const favFrontend = path.join(FRONTEND_PUBLIC_DIR, favName);
    const favWorkspace = path.resolve(WORKSPACE_ROOT, 'public', favName);
    app.get(`/${favName}`, (_req, res, next) => {
      if (fs.existsSync(favFrontend)) return res.sendFile(favFrontend);
      if (fs.existsSync(favWorkspace)) return res.sendFile(favWorkspace);
      next();
    });
  }

  app.get('/api/health', handleHealthCheck);

  // Lazily ensure seed data exists on first API call
  app.use('/api', async (_req, _res, next) => {
    try {
      await ensureSeeded();
      next();
    } catch (err) {
      console.error('Database seed/connectivity check failed:', err);
      next();
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', publicRoutes);
  app.use('/api', streamRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', userRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (options?.mountFrontend === false || process.env.VITEST || IS_STANDALONE_API) {
    return app;
  }

  const distDir = path.resolve(WORKSPACE_ROOT, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));

  if (process.env.NODE_ENV === 'production' && hasDistBuild) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    process.env.VITE_MIDDLEWARE_MODE = 'true';
    const vite = await createViteServer({
      configFile: path.resolve(FRONTEND_ROOT, 'vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  return app;
}
