import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Lock,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Sliders,
  Trash2,
  Wifi,
} from 'lucide-react';
import { apiFetch } from '../../services/api.ts';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
}

function formatUptime(secs: number): string {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${secs % 60}s`;
}

function statusBadgeClass(status: string): string {
  if (status === 'online' || status === 'valid' || status === 'healthy') {
    return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400';
  }
  if (status === 'degraded' || status === 'expiring') {
    return 'border-amber-500/30 bg-amber-500/15 text-amber-400';
  }
  if (status === 'offline' || status === 'invalid') {
    return 'border-red-500/30 bg-red-500/15 text-red-400';
  }
  return 'border-white/15 bg-white/5 text-slate-400';
}

export function AdminWebsitesSection({
  activeWebsiteId,
  onSelectWebsite,
  onWebsitesChanged,
}: {
  activeWebsiteId: number | null;
  onSelectWebsite: (id: number) => void;
  onWebsitesChanged?: () => void;
}) {
  const [websites, setWebsites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [specOpen, setSpecOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [connectorType, setConnectorType] = useState<'local' | 'remote_rest'>('remote_rest');
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [streamingBaseUrl, setStreamingBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [environment, setEnvironment] = useState('production');
  const [region, setRegion] = useState('Global');
  const [notes, setNotes] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    apiFetch('/api/admin/websites')
      .then((d) => setWebsites(d.websites || []))
      .catch((err) => setError(err?.message || 'Failed to load websites'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDomain('');
    setConnectorType('remote_rest');
    setApiBaseUrl('');
    setStreamingBaseUrl('');
    setApiKey('');
    setEnvironment('production');
    setRegion('Global');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (site: any) => {
    setEditing(site);
    setName(site.name || '');
    setDomain(site.domain || '');
    setConnectorType(site.connectorType === 'local' ? 'local' : 'remote_rest');
    setApiBaseUrl(site.apiBaseUrl || '');
    setStreamingBaseUrl(site.streamingBaseUrl || '');
    setApiKey('');
    setEnvironment(site.environment || 'production');
    setRegion(site.region || 'Global');
    setNotes(site.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, any> = {
        name,
        domain,
        connectorType,
        apiBaseUrl,
        streamingBaseUrl,
        environment,
        region,
        notes,
      };
      if (apiKey.trim()) payload.apiKey = apiKey.trim();

      if (editing) {
        await apiFetch(`/api/admin/websites/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/websites', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      load();
      onWebsitesChanged?.();
    } catch (err: any) {
      setError(err?.message || 'Failed to save OTT website');
    } finally {
      setSaving(false);
    }
  };

  const runProbe = async (id: number, action: 'test-connection' | 'check-ssl') => {
    setTestingId(id);
    setError(null);
    try {
      await apiFetch(`/api/admin/websites/${id}/${action}`, { method: 'POST' });
      load();
      onWebsitesChanged?.();
    } catch (err: any) {
      setError(err?.message || 'Connection probe failed');
    } finally {
      setTestingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/admin/websites/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      load();
      onWebsitesChanged?.();
    } catch (err: any) {
      setError(err?.message || 'Cannot delete website');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-white">Connected OTT Websites</h2>
          <p className="text-xs text-slate-400">
            Manage your main website or connect additional OTT websites so you can switch between them from the top selector.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSpecOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#10141E] px-3 text-xs font-semibold text-white hover:bg-white/5"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Connector Spec</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            <span>Connect New OTT Website</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="skeleton-shimmer h-48 rounded-xl" />
          <div className="skeleton-shimmer h-48 rounded-xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {websites.map((site) => {
            const isSelected = activeWebsiteId === site.id || (!activeWebsiteId && site.isPrimary);
            return (
              <div
                key={site.id}
                className={`rounded-xl border bg-[#10141E] p-5 transition-colors ${
                  isSelected ? 'border-amber-500/60' : 'border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-white">{site.name}</h3>
                      {site.isPrimary && (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                          Primary
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
                          Active Target
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono-num text-xs text-slate-400">
                      {site.domain || 'No domain configured'} · {site.connectorType === 'local' ? 'Local DB' : 'Remote REST API'}
                    </p>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${statusBadgeClass(
                      site.healthStatus
                    )}`}
                  >
                    {site.healthStatus}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#0A0D14] p-3 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-400">Latency</p>
                    <p className="font-mono-num font-semibold text-white">
                      {site.lastLatencyMs != null ? `${site.lastLatencyMs} ms` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">SSL Status</p>
                    <p className="font-semibold capitalize text-white">{site.sslStatus || 'unchecked'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Credential</p>
                    <p className="font-mono-num text-slate-300">{site.apiKeyPreview || 'Not set'}</p>
                  </div>
                </div>

                {site.lastError && (
                  <p className="mt-2 rounded bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-300">
                    {site.lastError}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {!isSelected && (
                    <button
                      type="button"
                      onClick={() => onSelectWebsite(site.id)}
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      Switch Dashboard to Site
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={testingId === site.id}
                    onClick={() => runProbe(site.id, 'test-connection')}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/5"
                  >
                    <Wifi className="h-3.5 w-3.5" />
                    <span>{testingId === site.id ? 'Testing...' : 'Test API'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={testingId === site.id}
                    onClick={() => runProbe(site.id, 'check-ssl')}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/5"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Check SSL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(site)}
                    className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
                  >
                    Edit
                  </button>
                  {!site.isPrimary && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(site)}
                      className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                      aria-label={`Remove ${site.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-display text-lg font-bold text-white">
              {editing ? `Configure ${editing.name}` : 'Connect OTT Website'}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Website Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="CineBangla OTT"
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Primary Domain</label>
                <input
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="stream.example.com"
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Connector Type</label>
                <select
                  value={connectorType}
                  disabled={Boolean(editing?.isPrimary)}
                  onChange={(e) => setConnectorType(e.target.value as 'local' | 'remote_rest')}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                >
                  <option value="remote_rest">Remote OTT REST Connector</option>
                  <option value="local">Local Database Instance</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Environment & Region</label>
                <div className="flex gap-2">
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-2 text-xs text-white"
                  >
                    <option value="production">Production</option>
                    <option value="staging">Staging</option>
                    <option value="backup">Failover</option>
                  </select>
                  <input
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Global"
                    className="h-9 w-24 rounded-lg border border-white/15 bg-[#0A0D14] px-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {connectorType === 'remote_rest' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Remote OTT Backend Base URL
                  </label>
                  <input
                    value={apiBaseUrl}
                    onChange={(e) => setApiBaseUrl(e.target.value)}
                    placeholder="https://api.ott-site-2.com"
                    className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Admin API Key / Bearer Token {editing?.hasApiKey && '(leave blank to keep existing encrypted key)'}
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={editing?.apiKeyPreview || 'vx_live_...'}
                    className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Streaming Origin Base URL</label>
              <input
                value={streamingBaseUrl}
                onChange={(e) => setStreamingBaseUrl(e.target.value)}
                placeholder="https://cdn.ott-site.com"
                className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0A0D14] p-2.5 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-lg border border-white/15 px-4 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950"
              >
                {saving ? 'Saving...' : 'Save Website'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#10141E] p-6">
            <h3 className="font-display text-base font-bold text-white">Disconnect Website?</h3>
            <p className="mt-2 text-xs text-slate-400">
              Remove <span className="font-semibold text-white">{deleteTarget.name}</span> from this centralized control plane? Remote data is not deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-lg border border-white/15 px-3 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-bold text-white"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      )}

      {specOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-base font-bold text-white">Remote OTT Node Connector Specification</h3>
              <button
                type="button"
                onClick={() => setSpecOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              When switching to a remote OTT site in the Website Selector, this server decrypts the stored credential
              in memory and proxies requests to your remote OTT backend using standard Bearer authentication:
            </p>
            <div className="rounded-lg border border-white/10 bg-[#0A0D14] p-3 font-mono-num text-[11px] text-slate-300 space-y-1">
              <p>GET  {'<apiBaseUrl>'}/api/health</p>
              <p>GET  {'<apiBaseUrl>'}/api/admin/overview</p>
              <p>CRUD {'<apiBaseUrl>'}/api/admin/contents | /channels | /users | /packages</p>
              <p>Header: Authorization: Bearer {'<encrypted-secret>'}</p>
            </div>
            <p className="text-[11px] text-slate-400">
              Keys are encrypted at rest with AES-256-GCM and never transmitted back to browser clients.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminDomainsSection() {
  const [domains, setDomains] = useState<any[]>([]);
  const [checkingId, setCheckingId] = useState<number | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [domainVal, setDomainVal] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    apiFetch('/api/admin/domains')
      .then((d) => setDomains(d.domains || []))
      .catch((err) => setError(err?.message || 'Failed to load domains'));
  };

  useEffect(() => {
    load();
  }, []);

  const checkSsl = async (id: number) => {
    setCheckingId(id);
    setError(null);
    try {
      await apiFetch(`/api/admin/websites/${id}/check-ssl`, { method: 'POST' });
      load();
    } catch (err: any) {
      setError(err?.message || 'SSL verification failed');
    } finally {
      setCheckingId(null);
    }
  };

  const saveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/api/admin/websites/${editing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ domain: domainVal }),
    });
    setEditing(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-base font-bold text-white">Domain &amp; SSL Certificate Check</h2>
        <p className="text-xs text-slate-400">
          Set your website domain name and check whether DNS and HTTPS SSL certificates are working properly.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400">
            <tr>
              <th className="p-3">Website</th>
              <th className="p-3">Domain</th>
              <th className="p-3">DNS Lookup</th>
              <th className="p-3">SSL / TLS Status</th>
              <th className="p-3">Expires</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {domains.map((d) => (
              <tr key={d.id}>
                <td className="p-3 font-semibold text-white">{d.name}</td>
                <td className="p-3 font-mono-num text-slate-300">{d.domain || '—'}</td>
                <td className="p-3">
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      d.dnsVerified ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400' : 'border-white/15 text-slate-400'
                    }`}
                  >
                    {d.dnsVerified ? d.dnsTarget || 'Verified' : 'Unverified'}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold capitalize ${statusBadgeClass(d.sslStatus)}`}>
                    {d.sslStatus}
                  </span>
                  {d.sslIssuer && <p className="mt-0.5 text-[11px] text-slate-400">{d.sslIssuer}</p>}
                </td>
                <td className="p-3 font-mono-num text-slate-400">
                  {d.sslExpiresAt ? new Date(d.sslExpiresAt).toLocaleDateString() : '—'}
                </td>
                <td className="p-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(d);
                      setDomainVal(d.domain || '');
                    }}
                    className="rounded border border-white/15 px-2.5 py-1 text-slate-300 hover:bg-white/5"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={checkingId === d.id}
                    onClick={() => checkSsl(d.id)}
                    className="rounded bg-amber-500 px-3 py-1 font-bold text-slate-950"
                  >
                    {checkingId === d.id ? 'Checking...' : 'Verify DNS & SSL'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={saveDomain} className="w-full max-w-md rounded-xl border border-white/15 bg-[#10141E] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white">Edit Domain — {editing.name}</h3>
            <input
              value={domainVal}
              onChange={(e) => setDomainVal(e.target.value)}
              placeholder="play.mydomain.com"
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 rounded-lg border border-white/15 px-4 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="h-9 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950">
                Save Domain
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminStreamingConfigSection() {
  const [configMap, setConfigMap] = useState<Record<string, string>>({});
  const [metaList, setMetaList] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/api/admin/streaming-config').then((d) => {
      const rows = d.config || [];
      setMetaList(rows);
      setConfigMap(Object.fromEntries(rows.map((r: any) => [r.key, r.value])));
    });
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch('/api/admin/streaming-config', {
        method: 'PUT',
        body: JSON.stringify({ config: configMap }),
      });
      setMsg('Streaming & HLS CDN configuration saved.');
    } finally {
      setSaving(false);
    }
  };

  const runSweep = async () => {
    setSweeping(true);
    setMsg(null);
    try {
      const res = await apiFetch('/api/admin/streaming-config/sweep-now', { method: 'POST' });
      const s = res.summary || {};
      setMsg(`HLS Health Sweep finished: ${s.healthy ?? 0} healthy, ${s.offline ?? 0} offline checked.`);
    } finally {
      setSweeping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">Streaming & HLS Failover Configuration</h2>
          <p className="text-xs text-slate-400">
            Configure CDN origins, ABR ladders, monitor intervals, and automated HLS failover thresholds.
          </p>
        </div>
        <button
          type="button"
          disabled={sweeping}
          onClick={runSweep}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-[#10141E] px-3.5 text-xs font-semibold text-white hover:bg-white/5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${sweeping ? 'animate-spin' : ''}`} />
          <span>{sweeping ? 'Running HLS Sweep...' : 'Run Live HLS Check Now'}</span>
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {msg}
        </div>
      )}

      <form onSubmit={save} className="rounded-xl border border-white/10 bg-[#10141E] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Sliders className="h-4 w-4 text-amber-400" />
          <h3 className="font-display text-sm font-bold text-white">Pipeline Parameters</h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {metaList.map((item) => (
            <div key={item.key} className="space-y-1">
              <label className="block font-mono-num text-xs font-semibold text-white">{item.key}</label>
              <p className="text-[11px] text-slate-400">{item.description}</p>
              <input
                value={configMap[item.key] ?? ''}
                onChange={(e) => setConfigMap((prev) => ({ ...prev, [item.key]: e.target.value }))}
                className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded-lg bg-amber-500 px-6 text-xs font-bold text-slate-950 hover:bg-amber-400"
        >
          {saving ? 'Saving...' : 'Save Streaming Configuration'}
        </button>
      </form>
    </div>
  );
}

export function AdminMonitoringSection() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | 'unresolved'>('all');

  const load = () => {
    setLoading(true);
    setError(null);
    apiFetch('/api/admin/monitoring')
      .then(setData)
      .catch((err) => setError(err?.message || 'Failed to load server telemetry'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleResolved = async (id: number, resolved: boolean) => {
    await apiFetch(`/api/admin/error-logs/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved }),
    });
    load();
  };

  if (loading && !data) {
    return <div className="skeleton-shimmer h-80 rounded-xl" />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-xs text-red-200 flex items-center justify-between">
        <span>{error}</span>
        <button type="button" onClick={load} className="rounded bg-white/10 px-3 py-1.5 text-white">
          Retry
        </button>
      </div>
    );
  }

  const srv = data?.server || {};
  const mem = srv.memory || {};
  const disk = srv.disk;
  const streams = data?.streams || {};
  const errorLogs = (data?.errorLogs || []).filter((l: any) =>
    logFilter === 'unresolved' ? !l.resolved : true
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">Server Monitoring & Troubleshooting</h2>
          <p className="text-xs text-slate-400">
            Host: <span className="font-mono-num text-slate-300">{srv.hostname}</span> · Node {srv.nodeVersion} · Uptime{' '}
            <span className="font-mono-num text-emerald-400">{formatUptime(srv.uptimeSeconds || 0)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-[#10141E] px-3.5 text-xs font-semibold text-white hover:bg-white/5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Hardware & Database Live Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>CPU & Load Average</span>
            <Cpu className="h-4 w-4 text-amber-400" />
          </div>
          <p className="font-mono-num text-xl font-bold text-white">{srv.cpuCount || 1} vCPU</p>
          <p className="truncate text-[11px] text-slate-400">
            Load: {(srv.loadAvg || [0, 0, 0]).join(' / ')}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Memory Usage</span>
            <Server className="h-4 w-4 text-sky-400" />
          </div>
          <p className="font-mono-num text-xl font-bold text-white">{mem.usedPercent || 0}%</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-sky-500" style={{ width: `${mem.usedPercent || 0}%` }} />
          </div>
          <p className="text-[11px] text-slate-400">
            {formatBytes(mem.usedBytes || 0)} / {formatBytes(mem.totalBytes || 0)}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Storage Disk</span>
            <HardDrive className="h-4 w-4 text-purple-400" />
          </div>
          <p className="font-mono-num text-xl font-bold text-white">
            {disk ? `${disk.usedPercent}%` : 'N/A'}
          </p>
          {disk && (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-purple-500" style={{ width: `${disk.usedPercent}%` }} />
              </div>
              <p className="text-[11px] text-slate-400">{formatBytes(disk.freeBytes)} free</p>
            </>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Database & HLS</span>
            <Database className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono-num text-xl font-bold text-white">
            {srv.database?.ok ? `${srv.database.latencyMs} ms` : 'Error'}
          </p>
          <p className="text-[11px] text-slate-400">
            Streams: {streams.healthy || 0} OK · {streams.offline || 0} Offline
          </p>
        </div>
      </div>

      {/* Connected Website Health Matrix */}
      <div className="rounded-xl border border-white/10 bg-[#10141E] p-5 space-y-3">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Globe className="h-4 w-4 text-amber-400" />
          <h3 className="font-display text-sm font-bold text-white">Website Uptime & Response Status</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.websites || []).map((w: any) => (
            <div key={w.id} className="rounded-lg border border-white/10 bg-[#0A0D14] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{w.name}</span>
                <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(w.healthStatus)}`}>
                  {w.healthStatus}
                </span>
              </div>
              <p className="mt-1 font-mono-num text-[11px] text-slate-400">
                Latency: {w.lastLatencyMs != null ? `${w.lastLatencyMs}ms` : '—'} · SSL: {w.sslStatus}
              </p>
              {w.lastError && <p className="mt-1 text-[11px] text-red-400 truncate">{w.lastError}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Error & Troubleshooting Logs */}
      <div className="rounded-xl border border-white/10 bg-[#10141E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-white">System Error & Troubleshooting Logs</h3>
          </div>
          <div className="flex gap-1 rounded-lg border border-white/10 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setLogFilter('all')}
              className={`rounded px-2.5 py-1 ${logFilter === 'all' ? 'bg-amber-500 font-bold text-slate-950' : 'text-slate-400'}`}
            >
              All ({(data?.errorLogs || []).length})
            </button>
            <button
              type="button"
              onClick={() => setLogFilter('unresolved')}
              className={`rounded px-2.5 py-1 ${logFilter === 'unresolved' ? 'bg-amber-500 font-bold text-slate-950' : 'text-slate-400'}`}
            >
              Open Issues
            </button>
          </div>
        </div>

        {errorLogs.length === 0 ? (
          <div className="flex items-center gap-2 py-4 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>No active system error alerts recorded. All services are operating cleanly.</span>
          </div>
        ) : (
          <div className="divide-y divide-white/5 text-xs">
            {errorLogs.map((log: any) => (
              <div key={log.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-red-400">
                      {log.source}
                    </span>
                    <span className="font-semibold text-white">{log.message}</span>
                  </div>
                  <p className="font-mono-num text-[11px] text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleResolved(log.id, !log.resolved)}
                  className={`shrink-0 rounded-lg border px-3 py-1 text-[11px] font-semibold ${
                    log.resolved
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : 'border-white/15 text-white hover:bg-white/5'
                  }`}
                >
                  {log.resolved ? 'Resolved' : 'Mark Resolved'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Built-in Troubleshooting Playbook */}
      <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h3 className="font-display text-sm font-bold text-white">Diagnostics & Troubleshooting Guide</h3>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#0A0D14] p-3">
            <p className="font-semibold text-white flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-amber-400" /> Remote Website Offline (502)
            </p>
            <p className="mt-1 text-slate-400">
              Verify the remote backend URL responds on <code className="font-mono-num">/api/health</code> and its Bearer API key matches under Admin Settings &gt; Connected Websites.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0D14] p-3">
            <p className="font-semibold text-white flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-400" /> SSL / Domain Validation Error
            </p>
            <p className="mt-1 text-slate-400">
              Ensure an A or CNAME record resolves publicly and port 443 serves a valid certificate chain.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0D14] p-3">
            <p className="font-semibold text-white flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5 text-amber-400" /> HLS Stream Degraded / 404
            </p>
            <p className="mt-1 text-slate-400">
              Use Stream URLs & Health or Streaming Config to run an instant HLS sweep; backup priority streams trigger automatically.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
