import { Router, type NextFunction, type Response } from 'express';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import os from 'node:os';
import tls from 'node:tls';
import { promisify } from 'node:util';
import { asc, desc, eq } from 'drizzle-orm';
import { db, verifyDatabaseConnection } from '../../../database/index.ts';
import {
  advertisements,
  apiKeys,
  channelStreams,
  channels,
  contentCategories,
  contents,
  episodes,
  managedWebsites,
  packages,
  payments,
  seasons,
  streamHealthLogs,
  subscriptions,
  systemErrorLogs,
  systemSettings,
  users,
} from '../../../database/schema/index.ts';
import {
  type AuthRequest,
  canAccessWebsite,
  decryptSecret,
  encryptSecret,
  maskSecretPreview,
  recordAuditLog,
} from '../middleware/auth.ts';
import { appCache, invalidatePublicCatalogCaches } from '../services/cache.ts';
import { runHourlyStreamHealthSweep } from '../services/hlsMonitor.ts';
import { slugify } from '../utils/slugify.ts';

const execFileAsync = promisify(execFile);

const PROXY_BYPASS_PREFIXES = [
  '/websites',
  '/monitoring',
  '/error-logs',
  '/api-keys',
  '/domains',
  '/streaming-config',
  '/advertisements',
  '/analytics/charts',
  '/series-tree',
];

function sanitizeWebsiteRow(row: typeof managedWebsites.$inferSelect) {
  const { apiKeyEncrypted: _ignored, ...safe } = row;
  return {
    ...safe,
    hasApiKey: Boolean(row.apiKeyEncrypted),
  };
}

function normalizeHostname(rawDomainOrUrl: string): string {
  const trimmed = rawDomainOrUrl.trim();
  if (!trimmed) return '';
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return new URL(withProto).hostname;
  } catch {
    return trimmed.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0];
  }
}

async function inspectDnsAndSsl(domainOrUrl: string): Promise<{
  hostname: string;
  dnsVerified: boolean;
  dnsTarget: string;
  sslStatus: 'valid' | 'expiring' | 'invalid' | 'unchecked';
  sslExpiresAt: Date | null;
  sslIssuer: string;
  error: string;
}> {
  const hostname = normalizeHostname(domainOrUrl);
  if (!hostname) {
    return {
      hostname: '',
      dnsVerified: false,
      dnsTarget: '',
      sslStatus: 'unchecked',
      sslExpiresAt: null,
      sslIssuer: '',
      error: 'No domain configured',
    };
  }

  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
    return {
      hostname,
      dnsVerified: true,
      dnsTarget: '127.0.0.1 (local runtime)',
      sslStatus: 'unchecked',
      sslExpiresAt: null,
      sslIssuer: 'Local HTTP development server',
      error: '',
    };
  }

  let dnsVerified = false;
  let dnsTarget = '';
  try {
    const lookup = await dns.lookup(hostname);
    dnsVerified = Boolean(lookup.address);
    dnsTarget = lookup.address;
  } catch (err: any) {
    return {
      hostname,
      dnsVerified: false,
      dnsTarget: '',
      sslStatus: 'invalid',
      sslExpiresAt: null,
      sslIssuer: '',
      error: `DNS resolution failed: ${err?.message || 'NXDOMAIN'}`,
    };
  }

  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port: 443,
        servername: hostname,
        timeout: 6000,
        rejectUnauthorized: false,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          socket.end();
          if (!cert || !cert.valid_to) {
            resolve({
              hostname,
              dnsVerified,
              dnsTarget,
              sslStatus: 'invalid',
              sslExpiresAt: null,
              sslIssuer: '',
              error: 'No TLS certificate presented on port 443',
            });
            return;
          }
          const expiresAt = new Date(cert.valid_to);
          const daysLeft = (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
          const issuerObj = cert.issuer as Record<string, string> | undefined;
          const issuer = issuerObj?.O || issuerObj?.CN || 'Verified CA';
          let sslStatus: 'valid' | 'expiring' | 'invalid' = 'valid';
          if (daysLeft <= 0 || !authorized) {
            sslStatus = authorized ? 'invalid' : daysLeft > 0 ? 'invalid' : 'invalid';
          } else if (daysLeft < 21) {
            sslStatus = 'expiring';
          }
          resolve({
            hostname,
            dnsVerified,
            dnsTarget,
            sslStatus,
            sslExpiresAt: expiresAt,
            sslIssuer: issuer,
            error: authorized ? '' : String(socket.authorizationError || 'Untrusted SSL certificate'),
          });
        } catch (err: any) {
          socket.destroy();
          resolve({
            hostname,
            dnsVerified,
            dnsTarget,
            sslStatus: 'invalid',
            sslExpiresAt: null,
            sslIssuer: '',
            error: err?.message || 'TLS certificate inspection error',
          });
        }
      }
    );

    socket.on('timeout', () => {
      socket.destroy();
      resolve({
        hostname,
        dnsVerified,
        dnsTarget,
        sslStatus: 'invalid',
        sslExpiresAt: null,
        sslIssuer: '',
        error: 'TLS connection timed out on port 443',
      });
    });

    socket.on('error', (err) => {
      resolve({
        hostname,
        dnsVerified,
        dnsTarget,
        sslStatus: 'invalid',
        sslExpiresAt: null,
        sslIssuer: '',
        error: `TLS error: ${err.message}`,
      });
    });
  });
}

async function getDiskStats(): Promise<{
  totalBytes: number;
  freeBytes: number;
  usedPercent: number;
} | null> {
  try {
    const { stdout } = await execFileAsync('df', ['-kP', process.cwd()]);
    const lines = stdout.trim().split('\n');
    if (lines.length < 2) return null;
    const cols = lines[1].trim().split(/\s+/);
    const totalKb = Number(cols[1]);
    const availKb = Number(cols[3]);
    if (!Number.isFinite(totalKb) || totalKb <= 0) return null;
    const usedKb = totalKb - availKb;
    return {
      totalBytes: totalKb * 1024,
      freeBytes: availKb * 1024,
      usedPercent: Math.round((usedKb / totalKb) * 100),
    };
  } catch {
    return null;
  }
}

export async function remoteWebsiteProxyMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const targetIdRaw = req.headers['x-target-website-id'];
  if (!targetIdRaw) return next();

  const targetId = Number(targetIdRaw);
  if (!Number.isFinite(targetId) || targetId <= 0) return next();

  const reqPath = req.path || '/';
  if (PROXY_BYPASS_PREFIXES.some((prefix) => reqPath.startsWith(prefix))) {
    return next();
  }

  if (!canAccessWebsite(req.currentUser, targetId)) {
    return res.status(403).json({ error: 'Access denied for selected OTT website' });
  }

  try {
    const [site] = await db
      .select()
      .from(managedWebsites)
      .where(eq(managedWebsites.id, targetId));

    if (!site) {
      return res.status(404).json({ error: 'Selected OTT website was not found' });
    }

    if (site.connectorType === 'local' || site.isPrimary) {
      return next();
    }

    const baseUrl = site.apiBaseUrl.trim().replace(/\/+$/, '');
    if (!baseUrl) {
      return res.status(400).json({
        error: `Remote API URL is not configured for "${site.name}". Edit this website under Websites & Connectors to add its backend API endpoint and API key.`,
      });
    }

    const rawApiKey = decryptSecret(site.apiKeyEncrypted);
    const targetUrl = `${baseUrl}/api/admin${req.url}`;
    const started = Date.now();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (rawApiKey) {
      headers['Authorization'] = `Bearer ${rawApiKey}`;
      headers['X-API-Key'] = rawApiKey;
    }

    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
    if (hasBody && !req.is('multipart/form-data')) {
      headers['Content-Type'] = 'application/json';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
        signal: controller.signal,
      });
      const latencyMs = Date.now() - started;
      const text = await upstream.text();
      let payload: any;
      try {
        payload = text ? JSON.parse(text) : {};
      } catch {
        payload = { error: text || `Upstream returned status ${upstream.status}` };
      }

      await db
        .update(managedWebsites)
        .set({
          healthStatus: upstream.ok ? 'online' : upstream.status >= 500 ? 'degraded' : 'online',
          lastLatencyMs: latencyMs,
          lastCheckedAt: new Date(),
          lastError: upstream.ok ? '' : String(payload?.error || `HTTP ${upstream.status}`),
          updatedAt: new Date(),
        })
        .where(eq(managedWebsites.id, site.id));

      return res.status(upstream.status).json(payload);
    } finally {
      clearTimeout(timer);
    }
  } catch (err: any) {
    const errMsg = err?.name === 'AbortError'
      ? 'Remote OTT API request timed out after 10s'
      : err?.message || 'Failed to connect to remote OTT backend';

    await db
      .update(managedWebsites)
      .set({
        healthStatus: 'offline',
        lastCheckedAt: new Date(),
        lastError: errMsg,
        updatedAt: new Date(),
      })
      .where(eq(managedWebsites.id, targetId));

    await db.insert(systemErrorLogs).values({
      websiteId: targetId,
      level: 'error',
      source: 'connector',
      message: errMsg,
      detailsJson: { method: req.method, path: req.originalUrl },
    });

    return res.status(502).json({
      error: `Remote OTT connector failure: ${errMsg}`,
    });
  }
}

export function createAdminMultiOttRouter(): Router {
  const router = Router();

  // -------------------------------------------------------------------------
  // A. Multi-OTT Website Registry & Connectors
  // -------------------------------------------------------------------------
  router.get('/websites', async (req: AuthRequest, res) => {
    const rows = await db.select().from(managedWebsites).orderBy(asc(managedWebsites.id));
    const accessible = rows.filter((r) => canAccessWebsite(req.currentUser, r.id));
    res.json({ websites: accessible.map(sanitizeWebsiteRow) });
  });

  router.post('/websites', async (req: AuthRequest, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      if (!name) return res.status(400).json({ error: 'Website name is required' });

      const rawApiKey = String(req.body?.apiKey || '').trim();
      const connectorType = req.body?.connectorType === 'local' ? 'local' : 'remote_rest';
      const apiBaseUrl = String(req.body?.apiBaseUrl || '').trim().replace(/\/+$/, '');

      const [created] = await db
        .insert(managedWebsites)
        .values({
          name,
          slug: slugify(req.body?.slug || name),
          domain: String(req.body?.domain || '').trim(),
          apiBaseUrl,
          streamingBaseUrl: String(req.body?.streamingBaseUrl || '').trim().replace(/\/+$/, ''),
          connectorType,
          apiKeyEncrypted: rawApiKey ? encryptSecret(rawApiKey) : '',
          apiKeyPreview: rawApiKey
            ? maskSecretPreview(rawApiKey)
            : connectorType === 'local'
            ? 'LOCAL-DB'
            : '',
          environment: String(req.body?.environment || 'production'),
          region: String(req.body?.region || 'Global'),
          accentColor: String(req.body?.accentColor || '#F59E0B'),
          isPrimary: Boolean(req.body?.isPrimary),
          isActive: req.body?.isActive !== false,
          healthStatus:
            connectorType === 'local'
              ? 'online'
              : apiBaseUrl
              ? 'unchecked'
              : 'unconfigured',
          notes: String(req.body?.notes || ''),
        })
        .returning();

      await recordAuditLog({
        actor: req.currentUser,
        action: 'website.create',
        entityType: 'managed_website',
        entityId: created.id,
        details: { name: created.name, connectorType: created.connectorType },
        ipAddress: req.ip || '',
      });

      res.status(201).json({ website: sanitizeWebsiteRow(created) });
    } catch (err: any) {
      if (err?.code === '23505') {
        return res.status(409).json({ error: 'A website with this slug already exists' });
      }
      res.status(500).json({ error: 'Failed to create OTT website' });
    }
  });

  router.patch('/websites/:id', async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!canAccessWebsite(req.currentUser, id)) {
        return res.status(403).json({ error: 'Unauthorized website access' });
      }
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (req.body?.name !== undefined) updates.name = String(req.body.name).trim();
      if (req.body?.domain !== undefined) updates.domain = String(req.body.domain).trim();
      if (req.body?.apiBaseUrl !== undefined) {
        updates.apiBaseUrl = String(req.body.apiBaseUrl).trim().replace(/\/+$/, '');
      }
      if (req.body?.streamingBaseUrl !== undefined) {
        updates.streamingBaseUrl = String(req.body.streamingBaseUrl).trim().replace(/\/+$/, '');
      }
      if (req.body?.connectorType !== undefined) {
        updates.connectorType = req.body.connectorType === 'local' ? 'local' : 'remote_rest';
      }
      if (req.body?.environment !== undefined) updates.environment = String(req.body.environment);
      if (req.body?.region !== undefined) updates.region = String(req.body.region);
      if (req.body?.accentColor !== undefined) updates.accentColor = String(req.body.accentColor);
      if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);
      if (req.body?.notes !== undefined) updates.notes = String(req.body.notes);

      const newApiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
      if (newApiKey) {
        updates.apiKeyEncrypted = encryptSecret(newApiKey);
        updates.apiKeyPreview = maskSecretPreview(newApiKey);
      }

      const [updated] = await db
        .update(managedWebsites)
        .set(updates)
        .where(eq(managedWebsites.id, id))
        .returning();

      if (!updated) return res.status(404).json({ error: 'Website not found' });

      await recordAuditLog({
        actor: req.currentUser,
        action: 'website.update',
        entityType: 'managed_website',
        entityId: id,
        ipAddress: req.ip || '',
      });

      res.json({ website: sanitizeWebsiteRow(updated) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update website' });
    }
  });

  router.delete('/websites/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(managedWebsites).where(eq(managedWebsites.id, id));
    if (!existing) return res.status(404).json({ error: 'Website not found' });
    if (existing.isPrimary) {
      return res.status(400).json({ error: 'Cannot delete the primary OTT website' });
    }
    await db.delete(managedWebsites).where(eq(managedWebsites.id, id));
    await recordAuditLog({
      actor: req.currentUser,
      action: 'website.delete',
      entityType: 'managed_website',
      entityId: id,
      details: { name: existing.name },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  router.post('/websites/:id/test-connection', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const [site] = await db.select().from(managedWebsites).where(eq(managedWebsites.id, id));
    if (!site) return res.status(404).json({ error: 'Website not found' });

    if (site.connectorType === 'local' || site.isPrimary) {
      const dbStatus = await verifyDatabaseConnection();
      const sslInfo = site.domain ? await inspectDnsAndSsl(site.domain) : null;
      const [updated] = await db
        .update(managedWebsites)
        .set({
          healthStatus: dbStatus.ok ? 'online' : 'offline',
          lastLatencyMs: dbStatus.latencyMs,
          lastCheckedAt: new Date(),
          lastError: '',
          dnsVerified: sslInfo ? sslInfo.dnsVerified : site.dnsVerified,
          dnsTarget: sslInfo ? sslInfo.dnsTarget : site.dnsTarget,
          sslStatus: sslInfo ? sslInfo.sslStatus : site.sslStatus,
          sslExpiresAt: sslInfo?.sslExpiresAt ?? site.sslExpiresAt,
          sslIssuer: sslInfo ? sslInfo.sslIssuer : site.sslIssuer,
          updatedAt: new Date(),
        })
        .where(eq(managedWebsites.id, id))
        .returning();

      return res.json({
        website: sanitizeWebsiteRow(updated),
        probe: { ok: dbStatus.ok, latencyMs: dbStatus.latencyMs, mode: 'local', sslInfo },
      });
    }

    const baseUrl = site.apiBaseUrl.trim().replace(/\/+$/, '');
    if (!baseUrl) {
      const [updated] = await db
        .update(managedWebsites)
        .set({
          healthStatus: 'unconfigured',
          lastCheckedAt: new Date(),
          lastError: 'API base URL is empty',
        })
        .where(eq(managedWebsites.id, id))
        .returning();
      return res.status(400).json({
        error: 'Configure API Base URL before testing remote connection',
        website: sanitizeWebsiteRow(updated),
      });
    }

    const started = Date.now();
    const rawKey = decryptSecret(site.apiKeyEncrypted);
    const headers: Record<string, string> = {};
    if (rawKey) {
      headers['Authorization'] = `Bearer ${rawKey}`;
      headers['X-API-Key'] = rawKey;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      let resp: globalThis.Response;
      try {
        resp = await fetch(`${baseUrl}/api/health`, { headers, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      const latencyMs = Date.now() - started;
      const sslInfo = await inspectDnsAndSsl(site.domain || baseUrl);
      const healthStatus = resp.ok ? 'online' : resp.status >= 500 ? 'offline' : 'degraded';

      const [updated] = await db
        .update(managedWebsites)
        .set({
          healthStatus,
          lastLatencyMs: latencyMs,
          lastCheckedAt: new Date(),
          lastError: resp.ok ? '' : `HTTP ${resp.status}`,
          dnsVerified: sslInfo.dnsVerified,
          dnsTarget: sslInfo.dnsTarget,
          sslStatus: sslInfo.sslStatus,
          sslExpiresAt: sslInfo.sslExpiresAt,
          sslIssuer: sslInfo.sslIssuer,
          updatedAt: new Date(),
        })
        .where(eq(managedWebsites.id, id))
        .returning();

      return res.json({
        website: sanitizeWebsiteRow(updated),
        probe: { ok: resp.ok, httpStatus: resp.status, latencyMs, sslInfo },
      });
    } catch (err: any) {
      const errMsg = err?.name === 'AbortError'
        ? 'Connection timed out after 8s'
        : err?.message || 'Remote host unreachable';
      const [updated] = await db
        .update(managedWebsites)
        .set({
          healthStatus: 'offline',
          lastLatencyMs: Date.now() - started,
          lastCheckedAt: new Date(),
          lastError: errMsg,
          updatedAt: new Date(),
        })
        .where(eq(managedWebsites.id, id))
        .returning();

      await db.insert(systemErrorLogs).values({
        websiteId: id,
        level: 'error',
        source: 'connector',
        message: `Health check failed for ${site.name}: ${errMsg}`,
        detailsJson: { apiBaseUrl: baseUrl },
      });

      return res.json({
        website: sanitizeWebsiteRow(updated),
        probe: { ok: false, error: errMsg },
      });
    }
  });

  router.post('/websites/:id/check-ssl', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const [site] = await db.select().from(managedWebsites).where(eq(managedWebsites.id, id));
    if (!site) return res.status(404).json({ error: 'Website not found' });

    const target = site.domain || site.apiBaseUrl;
    const sslInfo = await inspectDnsAndSsl(target);
    const [updated] = await db
      .update(managedWebsites)
      .set({
        dnsVerified: sslInfo.dnsVerified,
        dnsTarget: sslInfo.dnsTarget,
        sslStatus: sslInfo.sslStatus,
        sslExpiresAt: sslInfo.sslExpiresAt,
        sslIssuer: sslInfo.sslIssuer,
        lastCheckedAt: new Date(),
        lastError: sslInfo.error || site.lastError,
        updatedAt: new Date(),
      })
      .where(eq(managedWebsites.id, id))
      .returning();

    res.json({ website: sanitizeWebsiteRow(updated), sslInfo });
  });

  // -------------------------------------------------------------------------
  // B. Seasons/Episodes & Packages CRUD (content-categories handled in adminRoutes)
  // -------------------------------------------------------------------------

  router.get('/series-tree', async (_req, res) => {
    const seriesRows = await db
      .select()
      .from(contents)
      .where(eq(contents.contentType, 'series'))
      .orderBy(asc(contents.sortOrder), desc(contents.createdAt));

    const [allSeasons, allEpisodes] = await Promise.all([
      db.select().from(seasons).orderBy(asc(seasons.seasonNumber)),
      db.select().from(episodes).orderBy(asc(episodes.episodeNumber)),
    ]);

    const epsBySeason = new Map<number, typeof allEpisodes>();
    for (const ep of allEpisodes) {
      const arr = epsBySeason.get(ep.seasonId) || [];
      arr.push(ep);
      epsBySeason.set(ep.seasonId, arr);
    }

    const seasonsByContent = new Map<number, any[]>();
    for (const s of allSeasons) {
      const arr = seasonsByContent.get(s.contentId) || [];
      arr.push({ ...s, episodes: epsBySeason.get(s.id) || [] });
      seasonsByContent.set(s.contentId, arr);
    }

    res.json({
      series: seriesRows.map((c) => ({
        ...c,
        seasons: seasonsByContent.get(c.id) || [],
      })),
    });
  });

  router.patch('/seasons/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (req.body?.seasonNumber !== undefined) updates.seasonNumber = Number(req.body.seasonNumber);
    if (req.body?.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body?.synopsis !== undefined) updates.synopsis = String(req.body.synopsis);
    if (req.body?.releaseYear !== undefined) updates.releaseYear = Number(req.body.releaseYear);
    if (req.body?.isPublished !== undefined) updates.isPublished = Boolean(req.body.isPublished);
    const [updated] = await db.update(seasons).set(updates).where(eq(seasons.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Season not found' });
    invalidatePublicCatalogCaches();
    res.json({ season: updated });
  });

  router.patch('/episodes/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (req.body?.episodeNumber !== undefined) updates.episodeNumber = Number(req.body.episodeNumber);
    if (req.body?.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body?.synopsis !== undefined) updates.synopsis = String(req.body.synopsis);
    if (req.body?.thumbnailUrl !== undefined) updates.thumbnailUrl = String(req.body.thumbnailUrl).trim();
    if (req.body?.hlsUrl !== undefined) updates.hlsUrl = String(req.body.hlsUrl).trim();
    if (req.body?.durationMinutes !== undefined) updates.durationMinutes = Number(req.body.durationMinutes);
    if (req.body?.releaseDate !== undefined) updates.releaseDate = String(req.body.releaseDate);
    if (req.body?.isPublished !== undefined) updates.isPublished = Boolean(req.body.isPublished);
    const [updated] = await db.update(episodes).set(updates).where(eq(episodes.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Episode not found' });
    invalidatePublicCatalogCaches();
    res.json({ episode: updated });
  });

  router.post('/packages', async (req: AuthRequest, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      if (!name) return res.status(400).json({ error: 'Package name is required' });
      const [created] = await db
        .insert(packages)
        .values({
          name,
          slug: slugify(req.body?.slug || name),
          durationDays: Math.max(1, Number(req.body?.durationDays || 30)),
          priceCents: Math.max(0, Number(req.body?.priceCents || 0)),
          currency: String(req.body?.currency || 'USD'),
          maxDevices: Math.max(1, Number(req.body?.maxDevices || 2)),
          maxQuality: String(req.body?.maxQuality || '1080p'),
          description: String(req.body?.description || ''),
          features: Array.isArray(req.body?.features) ? req.body.features : [],
          isTrial: Boolean(req.body?.isTrial),
          isActive: req.body?.isActive !== false,
          sortOrder: Number(req.body?.sortOrder || 99),
        })
        .returning();
      invalidatePublicCatalogCaches();
      res.status(201).json({ package: created });
    } catch (err: any) {
      if (err?.code === '23505') return res.status(409).json({ error: 'Package slug already exists' });
      res.status(500).json({ error: 'Failed to create package' });
    }
  });

  router.delete('/packages/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    await db.delete(packages).where(eq(packages.id, id));
    invalidatePublicCatalogCaches();
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // C. Advertisements CRUD
  // -------------------------------------------------------------------------
  router.get('/advertisements', async (_req, res) => {
    const rows = await db
      .select()
      .from(advertisements)
      .orderBy(asc(advertisements.priority), desc(advertisements.createdAt));
    res.json({ advertisements: rows });
  });

  router.post('/advertisements', async (req: AuthRequest, res) => {
    try {
      const title = String(req.body?.title || '').trim();
      if (!title) return res.status(400).json({ error: 'Advertisement title is required' });
      const [created] = await db
        .insert(advertisements)
        .values({
          websiteId: req.body?.websiteId ? Number(req.body.websiteId) : null,
          title,
          placement: String(req.body?.placement || 'home_top'),
          mediaType: String(req.body?.mediaType || 'image'),
          mediaUrl: String(req.body?.mediaUrl || '').trim(),
          targetUrl: String(req.body?.targetUrl || '').trim(),
          altText: String(req.body?.altText || title),
          priority: Math.max(1, Number(req.body?.priority || 1)),
          startsAt: req.body?.startsAt ? new Date(req.body.startsAt) : null,
          endsAt: req.body?.endsAt ? new Date(req.body.endsAt) : null,
          isActive: req.body?.isActive !== false,
        })
        .returning();
      res.status(201).json({ advertisement: created });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to create advertisement' });
    }
  });

  router.patch('/advertisements/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (req.body?.websiteId !== undefined) {
      updates.websiteId = req.body.websiteId ? Number(req.body.websiteId) : null;
    }
    if (req.body?.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body?.placement !== undefined) updates.placement = String(req.body.placement);
    if (req.body?.mediaType !== undefined) updates.mediaType = String(req.body.mediaType);
    if (req.body?.mediaUrl !== undefined) updates.mediaUrl = String(req.body.mediaUrl).trim();
    if (req.body?.targetUrl !== undefined) updates.targetUrl = String(req.body.targetUrl).trim();
    if (req.body?.altText !== undefined) updates.altText = String(req.body.altText);
    if (req.body?.priority !== undefined) updates.priority = Math.max(1, Number(req.body.priority));
    if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);

    const [updated] = await db
      .update(advertisements)
      .set(updates)
      .where(eq(advertisements.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Advertisement not found' });
    res.json({ advertisement: updated });
  });

  router.delete('/advertisements/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    await db.delete(advertisements).where(eq(advertisements.id, id));
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // D. API Keys Management
  // -------------------------------------------------------------------------
  router.get('/api-keys', async (_req, res) => {
    const rows = await db.select().from(apiKeys).orderBy(desc(apiKeys.createdAt));
    res.json({
      apiKeys: rows.map(({ keyHash: _hash, ...safe }) => safe),
    });
  });

  router.post('/api-keys', async (req: AuthRequest, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      if (!name) return res.status(400).json({ error: 'API key name is required' });
      const rawSecret = `vx_live_${crypto.randomBytes(24).toString('hex')}`;
      const keyHash = crypto.createHash('sha256').update(rawSecret).digest('hex');
      const keyPrefix = `${rawSecret.slice(0, 12)}...${rawSecret.slice(-4)}`;
      const scopes = Array.isArray(req.body?.scopes) && req.body.scopes.length > 0
        ? req.body.scopes.map(String)
        : ['read:catalog', 'read:streams'];

      const [created] = await db
        .insert(apiKeys)
        .values({
          name,
          websiteId: req.body?.websiteId ? Number(req.body.websiteId) : null,
          keyPrefix,
          keyHash,
          scopes,
          rateLimitPerMin: Math.max(10, Number(req.body?.rateLimitPerMin || 120)),
          isActive: true,
          expiresAt: req.body?.expiresAt ? new Date(req.body.expiresAt) : null,
          createdByUserId: req.currentUser?.id ?? null,
        })
        .returning();

      await recordAuditLog({
        actor: req.currentUser,
        action: 'api_key.create',
        entityType: 'api_key',
        entityId: created.id,
        details: { name: created.name, scopes },
        ipAddress: req.ip || '',
      });

      const { keyHash: _h, ...safe } = created;
      res.status(201).json({ apiKey: safe, secretKey: rawSecret });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to generate API key' });
    }
  });

  router.patch('/api-keys/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);
    if (req.body?.rateLimitPerMin !== undefined) {
      updates.rateLimitPerMin = Math.max(10, Number(req.body.rateLimitPerMin));
    }
    if (req.body?.scopes !== undefined && Array.isArray(req.body.scopes)) {
      updates.scopes = req.body.scopes.map(String);
    }
    const [updated] = await db.update(apiKeys).set(updates).where(eq(apiKeys.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'API key not found' });
    const { keyHash: _h, ...safe } = updated;
    res.json({ apiKey: safe });
  });

  router.delete('/api-keys/:id', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    await db.delete(apiKeys).where(eq(apiKeys.id, id));
    await recordAuditLog({
      actor: req.currentUser,
      action: 'api_key.revoke',
      entityType: 'api_key',
      entityId: id,
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // E. Streaming Configuration & Domains
  // -------------------------------------------------------------------------
  router.get('/streaming-config', async (_req, res) => {
    const rows = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.category, 'streaming'))
      .orderBy(asc(systemSettings.key));
    res.json({ config: rows });
  });

  router.put('/streaming-config', async (req: AuthRequest, res) => {
    const updates = req.body?.config as Record<string, string>;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ error: 'Invalid streaming configuration payload' });
    }
    for (const [key, value] of Object.entries(updates)) {
      if (!key.startsWith('hls_')) continue;
      await db
        .insert(systemSettings)
        .values({
          key,
          value: String(value ?? ''),
          category: 'streaming',
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: { value: String(value ?? ''), updatedAt: new Date() },
        });
    }
    appCache.invalidatePrefix('settings:');
    await recordAuditLog({
      actor: req.currentUser,
      action: 'streaming_config.update',
      entityType: 'system_settings',
      details: { keys: Object.keys(updates) },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  router.post('/streaming-config/sweep-now', async (_req, res) => {
    const summary = await runHourlyStreamHealthSweep();
    res.json({ summary });
  });

  router.get('/domains', async (req: AuthRequest, res) => {
    const rows = await db.select().from(managedWebsites).orderBy(asc(managedWebsites.id));
    const accessible = rows.filter((r) => canAccessWebsite(req.currentUser, r.id));
    res.json({ domains: accessible.map(sanitizeWebsiteRow) });
  });

  // -------------------------------------------------------------------------
  // F. Real-Time Server Monitoring, Telemetry & Error Logs
  // -------------------------------------------------------------------------
  router.get('/monitoring', async (_req, res) => {
    try {
      const [dbStatus, disk, websites, allStreams, recentErrors, recentStreamLogs] =
        await Promise.all([
          verifyDatabaseConnection().catch(() => ({ ok: false, latencyMs: -1 })),
          getDiskStats(),
          db.select().from(managedWebsites).orderBy(asc(managedWebsites.id)),
          db.select().from(channelStreams),
          db
            .select()
            .from(systemErrorLogs)
            .orderBy(desc(systemErrorLogs.createdAt))
            .limit(40),
          db
            .select()
            .from(streamHealthLogs)
            .orderBy(desc(streamHealthLogs.checkedAt))
            .limit(30),
        ]);

      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      const cpus = os.cpus();

      const streamSummary = {
        total: allStreams.length,
        healthy: allStreams.filter((s) => s.healthStatus === 'healthy').length,
        degraded: allStreams.filter((s) => s.healthStatus === 'degraded').length,
        offline: allStreams.filter((s) => s.healthStatus === 'offline').length,
        unknown: allStreams.filter((s) => s.healthStatus === 'unknown').length,
      };

      res.json({
        server: {
          hostname: os.hostname(),
          platform: `${os.type()} ${os.release()} (${os.arch()})`,
          nodeVersion: process.version,
          uptimeSeconds: Math.round(process.uptime()),
          cpuCount: cpus.length,
          cpuModel: cpus[0]?.model || 'Virtual CPU',
          loadAvg: os.loadavg().map((n) => Number(n.toFixed(2))),
          memory: {
            totalBytes: totalMem,
            usedBytes: usedMem,
            freeBytes: freeMem,
            usedPercent: Math.round((usedMem / Math.max(1, totalMem)) * 100),
            processRssBytes: process.memoryUsage().rss,
          },
          disk,
          database: dbStatus,
        },
        websites: websites.map(sanitizeWebsiteRow),
        streams: streamSummary,
        errorLogs: recentErrors,
        streamLogs: recentStreamLogs,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to read system monitoring data' });
    }
  });

  router.get('/error-logs', async (_req, res) => {
    const rows = await db
      .select()
      .from(systemErrorLogs)
      .orderBy(desc(systemErrorLogs.createdAt))
      .limit(100);
    res.json({ logs: rows });
  });

  router.patch('/error-logs/:id/resolve', async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const resolved = req.body?.resolved !== false;
    const [updated] = await db
      .update(systemErrorLogs)
      .set({ resolved })
      .where(eq(systemErrorLogs.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Log entry not found' });
    res.json({ log: updated });
  });

  // -------------------------------------------------------------------------
  // G. Rich Chart Telemetry for Dashboard & Reports/Analytics
  // -------------------------------------------------------------------------
  router.get('/analytics/charts', async (_req, res) => {
    try {
      const [
        allContents,
        allUsers,
        allSubs,
        allPayments,
        allChannels,
        allStreams,
        allAds,
      ] = await Promise.all([
        db
          .select({
            id: contents.id,
            contentType: contents.contentType,
            language: contents.language,
            viewCount: contents.viewCount,
            isPublished: contents.isPublished,
          })
          .from(contents),
        db
          .select({
            id: users.id,
            role: users.role,
            status: users.status,
            createdAt: users.createdAt,
          })
          .from(users),
        db
          .select({
            id: subscriptions.id,
            status: subscriptions.status,
            amountPaidCents: subscriptions.amountPaidCents,
            createdAt: subscriptions.createdAt,
          })
          .from(subscriptions),
        db
          .select({
            id: payments.id,
            provider: payments.provider,
            status: payments.status,
            amountCents: payments.amountCents,
            createdAt: payments.createdAt,
          })
          .from(payments),
        db.select({ id: channels.id, isPublished: channels.isPublished }).from(channels),
        db
          .select({
            id: channelStreams.id,
            healthStatus: channelStreams.healthStatus,
            responseTimeMs: channelStreams.responseTimeMs,
          })
          .from(channelStreams),
        db.select().from(advertisements),
      ]);

      // Group payments by day (last 14 days)
      const dayBuckets = new Map<string, { revenueCents: number; count: number }>();
      for (let i = 13; i >= 0; i -= 1) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        dayBuckets.set(key, { revenueCents: 0, count: 0 });
      }
      for (const p of allPayments) {
        if (p.status !== 'completed') continue;
        const key = new Date(p.createdAt).toISOString().slice(0, 10);
        const bucket = dayBuckets.get(key);
        if (bucket) {
          bucket.revenueCents += p.amountCents;
          bucket.count += 1;
        }
      }

      const contentTypeCounts = ['movie', 'drama', 'series', 'sports'].map((t) => {
        const subset = allContents.filter((c) => c.contentType === t);
        return {
          type: t,
          count: subset.length,
          published: subset.filter((c) => c.isPublished).length,
          views: subset.reduce((sum, c) => sum + (c.viewCount || 0), 0),
        };
      });

      const languageCountsMap = new Map<string, number>();
      for (const c of allContents) {
        const lang = (c.language || 'Other').trim() || 'Other';
        languageCountsMap.set(lang, (languageCountsMap.get(lang) || 0) + 1);
      }
      const topLanguages = Array.from(languageCountsMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([language, total]) => ({ language, count: total }));

      const streamBreakdown = ['healthy', 'degraded', 'offline', 'unknown'].map((status) => ({
        status,
        count: allStreams.filter((s) => s.healthStatus === status).length,
      }));

      res.json({
        revenueSeries: Array.from(dayBuckets.entries()).map(([date, info]) => ({
          date,
          label: date.slice(5),
          revenueCents: info.revenueCents,
          count: info.count,
        })),
        contentTypeCounts,
        topLanguages,
        streamBreakdown,
        totals: {
          users: allUsers.length,
          activeUsers: allUsers.filter((u) => u.status === 'active').length,
          activeSubscriptions: allSubs.filter((s) => s.status === 'active').length,
          totalRevenueCents: allPayments
            .filter((p) => p.status === 'completed')
            .reduce((sum, p) => sum + p.amountCents, 0),
          channels: allChannels.length,
          streams: allStreams.length,
          adsActive: allAds.filter((a) => a.isActive).length,
          adImpressions: allAds.reduce((sum, a) => sum + (a.impressionsCount || 0), 0),
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to compute chart metrics' });
    }
  });

  return router;
}
