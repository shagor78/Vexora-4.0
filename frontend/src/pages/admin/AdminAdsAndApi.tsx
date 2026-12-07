import React, { useEffect, useState } from 'react';
import { Check, Copy, Key, Megaphone, Plus, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../services/api.ts';

export function AdminAdvertisementsSection() {
  const [ads, setAds] = useState<any[]>([]);
  const [websites, setWebsites] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [title, setTitle] = useState('');
  const [placement, setPlacement] = useState('home_top');
  const [mediaType, setMediaType] = useState('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [websiteId, setWebsiteId] = useState('');
  const [priority, setPriority] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    Promise.all([
      apiFetch('/api/admin/advertisements'),
      apiFetch('/api/admin/websites').catch(() => ({ websites: [] })),
    ])
      .then(([adData, wsData]) => {
        setAds(adData.advertisements || []);
        setWebsites(wsData.websites || []);
      })
      .catch((err) => setError(err?.message || 'Failed to load advertisements'));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setPlacement('home_top');
    setMediaType('image');
    setMediaUrl('');
    setTargetUrl('https://');
    setWebsiteId('');
    setPriority('1');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (ad: any) => {
    setEditing(ad);
    setTitle(ad.title);
    setPlacement(ad.placement);
    setMediaType(ad.mediaType);
    setMediaUrl(ad.mediaUrl);
    setTargetUrl(ad.targetUrl);
    setWebsiteId(ad.websiteId ? String(ad.websiteId) : '');
    setPriority(String(ad.priority || 1));
    setIsActive(Boolean(ad.isActive));
    setModalOpen(true);
  };

  const uploadBanner = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
    setMediaUrl(res.url);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      placement,
      mediaType,
      mediaUrl,
      targetUrl,
      websiteId: websiteId ? Number(websiteId) : null,
      priority: Number(priority || 1),
      isActive,
    };
    if (editing) {
      await apiFetch(`/api/admin/advertisements/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch('/api/admin/advertisements', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    setModalOpen(false);
    load();
  };

  const toggleActive = async (ad: any) => {
    await apiFetch(`/api/admin/advertisements/${ad.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !ad.isActive }),
    });
    load();
  };

  const remove = async (id: number) => {
    await apiFetch(`/api/admin/advertisements/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">Advertisement Campaigns & Placements</h2>
          <p className="text-xs text-slate-400">
            Control banner strips, pre-roll VAST tags, and player overlay promotions across websites.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950"
        >
          <Plus className="h-4 w-4" />
          <span>New Advertisement</span>
        </button>
      </div>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400">
            <tr>
              <th className="p-3">Campaign</th>
              <th className="p-3">Placement</th>
              <th className="p-3">Website Scope</th>
              <th className="p-3 text-right">Impressions</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {ads.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  No advertisements created yet. Create a campaign to manage ad slots.
                </td>
              </tr>
            ) : (
              ads.map((ad) => {
                const siteName = websites.find((w) => w.id === ad.websiteId)?.name || 'All Websites';
                return (
                  <tr key={ad.id}>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Megaphone className="h-4 w-4 text-amber-400" />
                        <div>
                          <p className="font-semibold text-white">{ad.title}</p>
                          <p className="font-mono-num text-[11px] text-slate-400">{ad.mediaType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 font-mono-num text-slate-300">{ad.placement}</td>
                    <td className="p-3 text-slate-300">{siteName}</td>
                    <td className="p-3 text-right font-mono-num text-slate-300">
                      {ad.impressionsCount} / {ad.clicksCount} clicks
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(ad)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          ad.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {ad.isActive ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(ad)}
                        className="rounded border border-white/15 px-2.5 py-1 text-slate-300"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(ad.id)}
                        className="rounded border border-red-500/30 p-1 text-red-400"
                        aria-label="Delete ad"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={save} className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">
              {editing ? 'Edit Advertisement' : 'Create Advertisement'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">Campaign Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Placement</label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                >
                  <option value="home_top">Homepage Top Banner</option>
                  <option value="banner_strip">Mid-page Promo Strip</option>
                  <option value="player_preroll">Player Pre-Roll Video / VAST</option>
                  <option value="player_overlay">Player Overlay Card</option>
                  <option value="sidebar">Catalog Sidebar</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Media Format</label>
                <select
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                >
                  <option value="image">Image Banner</option>
                  <option value="video">Video MP4/HLS</option>
                  <option value="vast_tag">VAST XML Tag</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Target Website</label>
                <select
                  value={websiteId}
                  onChange={(e) => setWebsiteId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                >
                  <option value="">All Connected Websites</option>
                  {websites.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Priority</label>
                <input
                  type="number"
                  min={1}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Creative Asset / VAST URL</label>
              <div className="flex gap-2">
                <input
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://... or upload image"
                  className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
                <label className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-3 text-xs text-white">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadBanner(f);
                    }}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Destination Click URL</label>
              <input
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>Active immediately</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-lg border border-white/15 px-4 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="h-9 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950">
                Save Campaign
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminApiManagementSection() {
  const [keys, setKeys] = useState<any[]>([]);
  const [websites, setWebsites] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [websiteId, setWebsiteId] = useState('');
  const [rateLimit, setRateLimit] = useState('120');
  const [scopes, setScopes] = useState<string[]>(['read:catalog', 'read:streams']);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = () => {
    Promise.all([
      apiFetch('/api/admin/api-keys'),
      apiFetch('/api/admin/websites').catch(() => ({ websites: [] })),
    ]).then(([k, w]) => {
      setKeys(k.apiKeys || []);
      setWebsites(w.websites || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const createKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/api-keys', {
      method: 'POST',
      body: JSON.stringify({
        name,
        websiteId: websiteId ? Number(websiteId) : null,
        rateLimitPerMin: Number(rateLimit || 120),
        scopes,
      }),
    });
    setRevealedSecret(res.secretKey);
    setCopied(false);
    setName('');
    load();
  };

  const toggleScope = (scope: string) => {
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-base font-bold text-white">API Keys & External Connector Tokens</h2>
        <p className="text-xs text-slate-400">
          Generate hashed Bearer keys for smart TV clients, mobile apps, and multi-website sync connectors.
        </p>
      </div>

      {revealedSecret && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
          <p className="text-xs font-bold text-amber-300">
            Copy your API key now — for security, the raw secret will never be displayed again:
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-lg bg-[#0A0D14] px-3 py-2 font-mono-num text-xs text-white">
              {revealedSecret}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(revealedSecret);
                setCopied(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={createKey} className="rounded-xl border border-white/10 bg-[#10141E] p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Key Label</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Android TV Production Client"
              className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Website Scope</label>
            <select
              value={websiteId}
              onChange={(e) => setWebsiteId(e.target.value)}
              className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            >
              <option value="">All Websites</option>
              {websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Rate Limit (req / min)</label>
            <input
              type="number"
              min={10}
              value={rateLimit}
              onChange={(e) => setRateLimit(e.target.value)}
              className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {['read:catalog', 'read:streams', 'write:content', 'manage:users', 'manage:billing'].map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => toggleScope(sc)}
              className={`rounded-md border px-2.5 py-1 font-mono-num text-[11px] font-semibold ${
                scopes.includes(sc)
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 text-slate-400'
              }`}
            >
              {sc}
            </button>
          ))}
        </div>

        <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950">
          <Key className="h-3.5 w-3.5" />
          <span>Generate New API Key</span>
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400">
            <tr>
              <th className="p-3">Key Name</th>
              <th className="p-3">Prefix</th>
              <th className="p-3">Scopes</th>
              <th className="p-3">Rate Limit</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {keys.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  No API keys issued yet.
                </td>
              </tr>
            ) : (
              keys.map((k) => (
                <tr key={k.id}>
                  <td className="p-3 font-semibold text-white">{k.name}</td>
                  <td className="p-3 font-mono-num text-slate-300">{k.keyPrefix}</td>
                  <td className="p-3 font-mono-num text-[11px] text-slate-400">
                    {(k.scopes || []).join(', ')}
                  </td>
                  <td className="p-3 font-mono-num text-slate-300">{k.rateLimitPerMin}/min</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/api-keys/${k.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isActive: !k.isActive }),
                        });
                        load();
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        k.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {k.isActive ? 'Active' : 'Revoked'}
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/api-keys/${k.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="rounded border border-red-500/30 px-2.5 py-1 text-red-400"
                    >
                      Revoke & Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
