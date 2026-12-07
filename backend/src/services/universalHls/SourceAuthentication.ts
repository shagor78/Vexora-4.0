import type { ResolvedAuthContext, ResolvedSource, SourceAuthConfig } from './types.ts';

interface StoredCredentialRule {
  hostPattern: string;
  auth: SourceAuthConfig;
}

function loadServerCredentialRules(): StoredCredentialRule[] {
  const raw = (process.env.HLS_SOURCE_CREDENTIALS_JSON || '').trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item) => item && typeof item.hostPattern === 'string' && item.auth && typeof item.auth === 'object'
      );
    }
  } catch {
    console.warn('[UniversalHLS] Invalid HLS_SOURCE_CREDENTIALS_JSON configuration; ignoring.');
  }
  return [];
}

function sanitizeHeaderValue(value: string): string {
  // Block CRLF header injection
  return String(value || '').replace(/[\r\n\0]+/g, ' ').trim();
}

function sanitizeHeaderName(name: string): string {
  return String(name || '').replace(/[^a-zA-Z0-9\-_]/g, '');
}

export function redactUrlCredentials(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    if (u.username || u.password) {
      u.username = '***';
      u.password = '***';
    }
    const sensitiveParams = ['token', 'auth', 'key', 'sig', 'signature', 'access_token', 'password', 'secret'];
    for (const p of sensitiveParams) {
      if (u.searchParams.has(p)) {
        u.searchParams.set(p, '***');
      }
    }
    return u.toString();
  } catch {
    return '[redacted-source-url]';
  }
}

export class SourceAuthentication {
  resolveAuth(resolved: ResolvedSource, explicitAuth?: SourceAuthConfig): ResolvedAuthContext {
    const serverRules = loadServerCredentialRules();
    const matchedRule = serverRules.find((r) => {
      const pattern = r.hostPattern.toLowerCase();
      const host = resolved.hostname.toLowerCase();
      if (pattern.startsWith('*.')) {
        return host === pattern.slice(2) || host.endsWith(pattern.slice(1));
      }
      return host === pattern;
    });

    const effectiveAuth: SourceAuthConfig = {
      ...(matchedRule?.auth || {}),
      ...(explicitAuth || {}),
    };

    const httpHeaders: Record<string, string> = {
      'User-Agent': 'VEXORA-UniversalHLS/1.0',
    };

    let authType = effectiveAuth.type || 'none';
    const urlObj = new URL(resolved.normalizedUrl);

    // Pick embedded URL basic/FTP credentials if no explicit credentials provided
    const effectiveUser = effectiveAuth.username || (urlObj.username ? decodeURIComponent(urlObj.username) : '');
    const effectivePass = effectiveAuth.password || (urlObj.password ? decodeURIComponent(urlObj.password) : '');

    if (authType === 'none') {
      if (effectiveAuth.token) {
        authType = 'bearer';
      } else if (effectiveAuth.queryToken) {
        authType = 'query_token';
      } else if (effectiveAuth.headers && Object.keys(effectiveAuth.headers).length > 0) {
        authType = 'headers';
      } else if (effectiveUser || effectivePass) {
        authType = resolved.protocol === 'ftp' || resolved.protocol === 'ftps' || resolved.protocol === 'sftp'
          ? 'ftp_credentials'
          : 'basic';
      }
    }

    if (authType === 'basic' && (effectiveUser || effectivePass)) {
      const encoded = Buffer.from(`${effectiveUser}:${effectivePass}`, 'utf8').toString('base64');
      httpHeaders['Authorization'] = `Basic ${encoded}`;
      // Strip embedded URL credentials so HTTP client relies cleanly on Authorization header
      urlObj.username = '';
      urlObj.password = '';
    } else if (authType === 'bearer' && effectiveAuth.token) {
      httpHeaders['Authorization'] = `Bearer ${sanitizeHeaderValue(effectiveAuth.token)}`;
    } else if (authType === 'query_token' && effectiveAuth.queryToken) {
      const paramName = sanitizeHeaderName(effectiveAuth.queryParamName || 'token') || 'token';
      urlObj.searchParams.set(paramName, sanitizeHeaderValue(effectiveAuth.queryToken));
    } else if (authType === 'ftp_credentials' && (effectiveUser || effectivePass)) {
      urlObj.username = effectiveUser;
      urlObj.password = effectivePass;
    }

    if (effectiveAuth.headers) {
      for (const [k, v] of Object.entries(effectiveAuth.headers)) {
        const cleanName = sanitizeHeaderName(k);
        const cleanVal = sanitizeHeaderValue(v);
        if (cleanName && cleanVal && cleanName.toLowerCase() !== 'host') {
          httpHeaders[cleanName] = cleanVal;
        }
      }
    }

    // FFmpeg -headers expects CRLF-separated "Key: Value\r\n" pairs
    const headerLines = Object.entries(httpHeaders).map(([k, v]) => `${k}: ${v}`);
    const ffprobeHeaderString = headerLines.length > 0 ? `${headerLines.join('\r\n')}\r\n` : '';

    return {
      authType,
      httpHeaders,
      ffprobeHeaderString,
      effectiveInputUrl: urlObj.toString(),
      redactedUrl: redactUrlCredentials(urlObj.toString()),
    };
  }
}
