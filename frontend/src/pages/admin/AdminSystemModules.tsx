import React, { useEffect, useState } from 'react';
import { Activity, CreditCard, Eye, EyeOff, FileText, Globe, KeyRound, RefreshCw, Upload, UserCog, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSiteConfig } from '../../context/SiteConfigContext.tsx';
import { apiFetch, formatCurrency } from '../../services/api.ts';

export function AdminNotificationsSection() {
  const [list, setList] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    apiFetch('/api/admin/notifications')
      .then((d) => setList(d.notifications || []))
      .catch((err: any) => setError(err?.message || 'Failed to load notifications'));
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setSaving(true);
          try {
            await apiFetch('/api/admin/notifications', {
              method: 'POST',
              body: JSON.stringify({ title, message, type }),
            });
            setTitle('');
            setMessage('');
            load();
          } catch (err: any) {
            setError(err?.message || 'Failed to send broadcast notification');
          } finally {
            setSaving(false);
          }
        }}
        className="rounded-xl border border-white/10 bg-[#10141E] p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-white">Broadcast Notification</h3>
        {error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">{error}</p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Notification Title"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white sm:col-span-2"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          >
            <option value="info">Information</option>
            <option value="promo">Promotion</option>
            <option value="billing">Billing Alert</option>
            <option value="system">System Notice</option>
          </select>
        </div>
        <textarea
          rows={2}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Message body..."
          className="w-full rounded-lg border border-white/15 bg-[#0A0D14] p-3 text-xs text-white"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-9 rounded-lg bg-amber-500 px-5 text-xs font-bold text-slate-950 disabled:opacity-60"
        >
          {saving ? 'Sending...' : 'Send Broadcast'}
        </button>
      </form>

      <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#10141E]">
        {list.map((n) => (
          <div key={n.id} className="p-4">
            <p className="text-sm font-semibold text-white">{n.title}</p>
            <p className="mt-1 text-xs text-slate-400">{n.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDevicesSection() {
  const [rows, setRows] = useState<any[]>([]);
  const load = () => {
    apiFetch('/api/admin/devices').then((d) => setRows(d.devices || []));
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-white/10 text-slate-400">
          <tr>
            <th className="p-3">User</th>
            <th className="p-3">Device & Platform</th>
            <th className="p-3">Last Active</th>
            <th className="p-3">Status</th>
            <th className="p-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((r) => (
            <tr key={r.device.id}>
              <td className="p-3 text-white">{r.userEmail || r.userName}</td>
              <td className="p-3 text-slate-300">
                {r.device.deviceName} · {r.device.platform}
              </td>
              <td className="p-3 font-mono-num text-slate-400">
                {new Date(r.device.lastActiveAt).toLocaleString()}
              </td>
              <td className="p-3">
                <span className={r.device.isRevoked ? 'text-red-400' : 'text-emerald-400'}>
                  {r.device.isRevoked ? 'Revoked' : 'Active'}
                </span>
              </td>
              <td className="p-3 text-right">
                {!r.device.isRevoked && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/devices/${r.device.id}`, { method: 'DELETE' });
                      load();
                    }}
                    className="rounded border border-red-500/30 px-2.5 py-1 text-red-400"
                  >
                    Revoke
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminRolesSection() {
  const [roles, setRoles] = useState<any[]>([]);
  const [websites, setWebsites] = useState<Array<{ id: number; name: string }>>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [perms, setPerms] = useState('content.manage, channels.manage');
  const [allWebsites, setAllWebsites] = useState(true);
  const [selectedWebsiteIds, setSelectedWebsiteIds] = useState<number[]>([]);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [editAllWebsites, setEditAllWebsites] = useState(true);
  const [editWebsiteIds, setEditWebsiteIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    Promise.all([
      apiFetch('/api/admin/roles'),
      apiFetch('/api/admin/websites').catch(() => ({ websites: [] })),
    ])
      .then(([rData, wData]) => {
        setRoles(rData.roles || []);
        setWebsites(wData.websites || []);
      })
      .catch((err: any) => setError(err?.message || 'Failed to load roles'));
  };
  useEffect(() => {
    load();
  }, []);

  const formatRoleScope = (ids: number[] | null | undefined) => {
    if (!Array.isArray(ids) || ids.length === 0) return 'All OTT Websites';
    return ids.map((id) => websites.find((w) => w.id === id)?.name || `Site #${id}`).join(', ');
  };

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await apiFetch('/api/admin/roles', {
              method: 'POST',
              body: JSON.stringify({
                name,
                description,
                permissions: perms
                  .split(',')
                  .map((p) => p.trim())
                  .filter(Boolean),
                allowedWebsiteIds: allWebsites ? null : selectedWebsiteIds,
              }),
            });
            setName('');
            setDescription('');
            setAllWebsites(true);
            setSelectedWebsiteIds([]);
            load();
          } catch (err: any) {
            setError(err?.message || 'Failed to create role');
          }
        }}
        className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-3"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Role Name"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white sm:col-span-3"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Role Description"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white sm:col-span-4"
          />
          <input
            type="text"
            value={perms}
            onChange={(e) => setPerms(e.target.value)}
            placeholder="Permissions (comma-separated)"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white sm:col-span-3"
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-amber-500 text-xs font-bold text-slate-950 sm:col-span-2"
          >
            Create Role
          </button>
        </div>

        {websites.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-300">
            <span className="font-semibold text-slate-400">Website Scope:</span>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={allWebsites}
                onChange={(e) => setAllWebsites(e.target.checked)}
                className="accent-amber-500"
              />
              <span>All Websites</span>
            </label>
            {!allWebsites &&
              websites.map((w) => (
                <label key={w.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedWebsiteIds.includes(w.id)}
                    onChange={(e) =>
                      setSelectedWebsiteIds((prev) =>
                        e.target.checked ? [...prev, w.id] : prev.filter((id) => id !== w.id)
                      )
                    }
                    className="accent-amber-500"
                  />
                  <span>{w.name}</span>
                </label>
              ))}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {roles.map((r) => (
          <div key={r.id} className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-sm font-bold text-white">{r.name}</p>
              <button
                type="button"
                onClick={() => {
                  const ids: number[] | null = Array.isArray(r.allowedWebsiteIds)
                    ? r.allowedWebsiteIds
                    : null;
                  setEditingRole(r);
                  setEditAllWebsites(!ids || ids.length === 0);
                  setEditWebsiteIds(ids || []);
                }}
                className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-[11px] text-white hover:bg-white/10"
              >
                <Globe className="h-3 w-3" />
                <span>Scope</span>
              </button>
            </div>
            <p className="text-xs text-slate-400">{r.description}</p>
            <p className="font-mono-num text-[11px] text-amber-300">
              Permissions: {(r.permissions || []).join(', ')}
            </p>
            <p className="text-[11px] text-emerald-400">
              Websites: {formatRoleScope(r.allowedWebsiteIds)}
            </p>
          </div>
        ))}
      </div>

      {editingRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch(`/api/admin/roles/${editingRole.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  allowedWebsiteIds: editAllWebsites ? null : editWebsiteIds,
                }),
              });
              setEditingRole(null);
              load();
            }}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-white">
              Role Website Scope: {editingRole.name}
            </h3>
            <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0A0D14] p-3 text-xs font-semibold text-white">
              <input
                type="checkbox"
                checked={editAllWebsites}
                onChange={(e) => setEditAllWebsites(e.target.checked)}
                className="accent-amber-500"
              />
              <span>All OTT Websites</span>
            </label>
            {!editAllWebsites && (
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-white/10 bg-[#0A0D14] p-3">
                {websites.map((w) => (
                  <label key={w.id} className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={editWebsiteIds.includes(w.id)}
                      onChange={(e) =>
                        setEditWebsiteIds((prev) =>
                          e.target.checked ? [...prev, w.id] : prev.filter((id) => id !== w.id)
                        )
                      }
                      className="accent-amber-500"
                    />
                    <span>{w.name}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingRole(null)}
                className="h-9 rounded-lg border border-white/15 px-4 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-amber-500 px-5 text-xs font-bold text-slate-950"
              >
                Save Scope
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const KNOWN_WEBSITE_KEYS = [
  { key: 'platform_name', label: 'Website Name', category: 'branding', placeholder: 'VEXORA' },
  { key: 'logo_url', label: 'Brand Logo URL', category: 'branding', placeholder: '/uploads/logo.png', upload: true },
  { key: 'favicon_url', label: 'Favicon URL', category: 'branding', placeholder: '/uploads/favicon.png', upload: true },
  { key: 'footer_tagline', label: 'Footer Tagline', category: 'branding', placeholder: 'Commercial OTT cinema and live IPTV streaming.' },
  { key: 'support_email', label: 'Contact / Support Email', category: 'contact', placeholder: 'support@vexora.tv' },
  { key: 'contact_phone', label: 'Contact Phone', category: 'contact', placeholder: '+1 (800) 555-0199' },
  { key: 'contact_address', label: 'Business Address', category: 'contact', placeholder: 'Broadcast Plaza Suite 400, New York, NY' },
  { key: 'seo_title', label: 'Default SEO Title', category: 'seo', placeholder: 'VEXORA — OTT & Live IPTV Streaming' },
  { key: 'seo_description', label: 'Default SEO Meta Description', category: 'seo', placeholder: 'Stream Live TV, Movies, Drama, Web Series & Sports.' },
  { key: 'social_facebook', label: 'Facebook URL', category: 'social', placeholder: 'https://facebook.com/...' },
  { key: 'social_youtube', label: 'YouTube URL', category: 'social', placeholder: 'https://youtube.com/...' },
  { key: 'social_instagram', label: 'Instagram URL', category: 'social', placeholder: 'https://instagram.com/...' },
  { key: 'social_x', label: 'X / Twitter URL', category: 'social', placeholder: 'https://x.com/...' },
];

export function AdminSettingsSection() {
  const { refreshSiteConfig } = useSiteConfig();
  const [settingsMap, setSettingsMap] = useState<Record<string, { value: string; description: string; category: string }>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    apiFetch('/api/admin/settings')
      .then((d) => {
        const rows: Array<{ key: string; value: string; description: string; category: string }> = d.settings || [];
        const map: Record<string, { value: string; description: string; category: string }> = {};
        for (const meta of KNOWN_WEBSITE_KEYS) {
          const match = rows.find((r) => r.key === meta.key);
          map[meta.key] = {
            value: match?.value || '',
            description: match?.description || meta.label,
            category: match?.category || meta.category,
          };
        }
        setSettingsMap(map);
        setLoaded(true);
      })
      .catch((err: any) => {
        setError(err?.message || 'Failed to load website settings');
      });
  };

  useEffect(() => {
    load();
  }, []);

  const uploadBrandAsset = async (file: File, key: string) => {
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
      setSettingsMap((prev) => ({
        ...prev,
        [key]: { ...(prev[key] || { description: key, category: 'branding' }), value: res.url },
      }));
    } catch (err: any) {
      setError(err?.message || 'Failed to upload brand image');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loaded) {
      setError('Settings are still loading. Please wait a moment and try again.');
      return;
    }
    setSaved(false);
    setError(null);
    setSaving(true);
    try {
      const payloadSettings = KNOWN_WEBSITE_KEYS.map((meta) => ({
        key: meta.key,
        value: settingsMap[meta.key]?.value ?? '',
        category: meta.category,
      }));
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: payloadSettings }),
      });
      await refreshSiteConfig();
      setSaved(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to save website settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
    <form onSubmit={handleSave} className="space-y-6">
      {error && (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </p>
      )}
      {saved && (
        <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          Website settings updated and reflected across Navbar, Footer, and SEO metadata immediately.
        </p>
      )}

      {/* Brand, Contact, SEO & Social Settings */}
      <div className="rounded-xl border border-white/10 bg-[#10141E] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Globe className="h-4 w-4 text-amber-400" />
          <h3 className="font-display text-sm font-bold text-white">Website Branding, Contact & SEO</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {KNOWN_WEBSITE_KEYS.map((meta) => {
            const val = settingsMap[meta.key]?.value ?? '';
            return (
              <div key={meta.key} className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">{meta.label}</label>
                <div className="flex items-center gap-2">
                  {meta.upload && val && (
                    <img src={val} alt="" className="h-10 w-10 rounded border border-white/10 object-contain bg-black/40 p-1" />
                  )}
                  <input
                    type="text"
                    value={val}
                    placeholder={meta.placeholder}
                    onChange={(e) =>
                      setSettingsMap((prev) => ({
                        ...prev,
                        [meta.key]: {
                          ...(prev[meta.key] || { description: meta.label, category: meta.category }),
                          value: e.target.value,
                        },
                      }))
                    }
                    className="h-10 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                  />
                  {meta.upload && (
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-white hover:bg-white/10">
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) uploadBrandAsset(f, meta.key);
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="h-10 rounded-lg bg-amber-500 px-6 text-xs font-bold text-slate-950 hover:bg-amber-400"
      >
        {saving ? 'Saving...' : 'Save Website Settings'}
      </button>
    </form>

      <AdminSecurityPasswordCard />
      <AdminQuickUserEditorCard />
    </div>
  );
}

function AdminSecurityPasswordCard() {
  const { user, refreshSession } = useAuth();

  // Admin username / email state
  const [adminUsername, setAdminUsername] = useState(user?.fullName || '');
  const [adminEmail, setAdminEmail] = useState(user?.email || '');
  const [adminPhone, setAdminPhone] = useState(user?.phone || '');
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [showProfilePass, setShowProfilePass] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Admin password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassFields, setShowPassFields] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.id) {
      setAdminUsername(user.fullName || '');
      setAdminEmail(user.email || '');
      setAdminPhone(user.phone || '');
    }
    // Sync only when active admin user identity switches so typing is never overwritten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleProfileChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const res = await apiFetch('/api/auth/admin/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: adminUsername,
          email: adminEmail,
          phone: adminPhone || null,
          currentPassword: profileCurrentPassword,
        }),
      });
      await refreshSession();
      setProfileMsg(res.message || 'Admin username and email updated successfully.');
      setProfileCurrentPassword('');
    } catch (e: any) {
      setProfileErr(e?.message || 'Failed to update admin username');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    if (newPassword !== confirmPassword) {
      setErr('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch('/api/auth/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMsg(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: any) {
      setErr(e?.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleProfileChange} className="rounded-xl border border-white/10 bg-[#10141E] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <UserCog className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-white">Change Admin Username &amp; Login Email</h3>
          </div>
          <span className="text-[11px] text-slate-400">Used to sign in at Admin Portal</span>
        </div>
        {profileErr && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
            {profileErr}
          </p>
        )}
        {profileMsg && (
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
            {profileMsg}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Admin Username</label>
            <input
              type="text"
              required
              minLength={2}
              value={adminUsername}
              onChange={(e) => setAdminUsername(e.target.value)}
              placeholder="Admin username"
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Admin Login Email</label>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="admin@domain.com"
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Phone (Optional)</label>
            <input
              type="text"
              value={adminPhone}
              onChange={(e) => setAdminPhone(e.target.value)}
              placeholder="+880..."
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Current Password (Verify)</label>
            <div className="relative">
              <input
                type={showProfilePass ? 'text' : 'password'}
                required
                value={profileCurrentPassword}
                onChange={(e) => setProfileCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] pl-3 pr-9 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => setShowProfilePass((p) => !p)}
                aria-label="Toggle current password visibility"
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-white"
              >
                {showProfilePass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="h-9 rounded-lg bg-amber-500 px-5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
        >
          {savingProfile ? 'Updating...' : 'Update Admin Username & Email'}
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="rounded-xl border border-white/10 bg-[#10141E] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-white">Change Admin Password</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowPassFields((p) => !p)}
            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
          >
            {showPassFields ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showPassFields ? 'Hide Passwords' : 'Show Passwords'}</span>
          </button>
        </div>
        {err && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">{err}</p>}
        {msg && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">{msg}</p>}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Current Password</label>
            <input
              type={showPassFields ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">New Password (min 8 chars)</label>
            <input
              type={showPassFields ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Confirm New Password</label>
            <input
              type={showPassFields ? 'text' : 'password'}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-9 rounded-lg border border-white/15 bg-white/5 px-5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-60"
        >
          {saving ? 'Updating...' : 'Update Admin Password'}
        </button>
      </form>
    </div>
  );
}

function AdminQuickUserEditorCard() {
  const { user: currentUser, refreshSession } = useAuth();
  const [usersList, setUsersList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('user');
  const [status, setStatus] = useState('active');
  const [emailVerified, setEmailVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadUsers = () => {
    apiFetch('/api/admin/users')
      .then((d) => {
        const rows = d.users || [];
        setUsersList(rows);
        if (!selectedUserId && rows.length > 0) {
          const first = rows[0];
          setSelectedUserId(String(first.id));
          setFullName(first.fullName || '');
          setEmail(first.email || '');
          setPhone(first.phone || '');
          setRole(first.role || 'user');
          setStatus(first.status || 'active');
          setEmailVerified(Boolean(first.emailVerified));
        }
      })
      .catch((e: any) => {
        setErr(e?.message || 'Failed to load users list');
      });
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectUser = (idStr: string) => {
    setSelectedUserId(idStr);
    setMsg(null);
    setErr(null);
    setNewPassword('');
    const found = usersList.find((u) => String(u.id) === idStr);
    if (found) {
      setFullName(found.fullName || '');
      setEmail(found.email || '');
      setPhone(found.phone || '');
      setRole(found.role || 'user');
      setStatus(found.status || 'active');
      setEmailVerified(Boolean(found.emailVerified));
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setMsg(null);
    setErr(null);
    if (newPassword && newPassword.length < 8) {
      setErr('New user password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        fullName,
        email: email || null,
        phone: phone || null,
        role,
        status,
        emailVerified,
      };
      if (newPassword.trim()) {
        payload.newPassword = newPassword;
      }
      await apiFetch(`/api/admin/users/${selectedUserId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setNewPassword('');
      setMsg('User profile data and password updated successfully.');
      loadUsers();
      if (currentUser && Number(selectedUserId) === currentUser.id) {
        await refreshSession();
      }
    } catch (e: any) {
      setErr(e?.message || 'Failed to update user account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveUser} className="rounded-xl border border-white/10 bg-[#10141E] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-amber-400" />
          <h3 className="font-display text-sm font-bold text-white">Edit User Data &amp; Set New Password</h3>
        </div>
        <select
          value={selectedUserId}
          onChange={(e) => handleSelectUser(e.target.value)}
          className="h-9 min-w-[240px] rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
        >
          {usersList.map((u) => (
            <option key={u.id} value={u.id}>
              {u.fullName || 'Unnamed'} ({u.email || u.phone || u.role}) — {u.role}
            </option>
          ))}
        </select>
      </div>

      {err && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">{err}</p>}
      {msg && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">{msg}</p>}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Full Name / Username</label>
          <input
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@domain.com"
            className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+880..."
            className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          >
            <option value="user">User</option>
            <option value="editor">Editor</option>
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Account Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          >
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">New Password (optional, min 8 chars)</label>
          <div className="relative">
            <input
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep existing"
              className="h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] pl-3 pr-9 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((p) => !p)}
              aria-label="Toggle user password visibility"
              className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-white"
            >
              {showNewPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={emailVerified}
            onChange={(e) => setEmailVerified(e.target.checked)}
            className="accent-amber-500"
          />
          <span>Email verified</span>
        </label>
        <button
          type="submit"
          disabled={saving || !selectedUserId}
          className="h-9 rounded-lg bg-amber-500 px-5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save User Data & Password'}
        </button>
      </div>
    </form>
  );
}

export function AdminAuditLogsSection({ onNavigateSection }: { onNavigateSection?: (s: string) => void }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [streamLogs, setStreamLogs] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'streams' | 'payments' | 'audit'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiFetch('/api/admin/audit-logs'),
      apiFetch('/api/admin/overview').catch(() => ({ recentStreamLogs: [], recentPayments: [] })),
    ])
      .then(([auditRes, ovRes]) => {
        setLogs(auditRes?.logs || []);
        setStreamLogs(ovRes?.recentStreamLogs || []);
        setRecentPayments(ovRes?.recentPayments || []);
      })
      .catch((err) => setError(err?.message || 'Failed to load logs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return <div className="skeleton-shimmer h-72 rounded-xl" />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-xs text-red-200">
        <span>{error}</span>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const tabs: Array<{ key: 'all' | 'streams' | 'payments' | 'audit'; label: string }> = [
    { key: 'all', label: 'All Logs' },
    { key: 'streams', label: `Stream Health (${streamLogs.length})` },
    { key: 'payments', label: `Recent Payments (${recentPayments.length})` },
    { key: 'audit', label: `Admin Audit (${logs.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#10141E] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.key
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#10141E] px-3 text-xs font-semibold text-white hover:bg-white/5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {(activeTab === 'all' || activeTab === 'streams' || activeTab === 'payments') && (
        <div
          className={`grid grid-cols-1 gap-6 ${
            activeTab === 'all' ? 'lg:grid-cols-2' : ''
          }`}
        >
          {(activeTab === 'all' || activeTab === 'streams') && (
            <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  <h3 className="font-display text-sm font-bold text-white">Recent Stream Health Events</h3>
                </div>
                {onNavigateSection && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('streams')}
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                  >
                    Manage Streams
                  </button>
                )}
              </div>
              <div className="mt-3 divide-y divide-white/5 text-xs">
                {streamLogs.length === 0 ? (
                  <p className="py-4 text-slate-400">
                    No stream checks logged yet. Run a stream test to log health telemetry.
                  </p>
                ) : (
                  streamLogs.map((log: any) => (
                    <div key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="font-semibold text-white capitalize">
                          {String(log.eventType || '').replace('_', ' ')} · Stream #{log.streamId}
                        </p>
                        <p className="truncate text-slate-400">{log.details}</p>
                      </div>
                      <span
                        className={`shrink-0 font-mono-num font-semibold ${
                          log.newStatus === 'healthy'
                            ? 'text-emerald-400'
                            : log.newStatus === 'degraded'
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }`}
                      >
                        {log.responseTimeMs ? `${log.responseTimeMs}ms` : log.newStatus}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {(activeTab === 'all' || activeTab === 'payments') && (
            <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-amber-400" />
                  <h3 className="font-display text-sm font-bold text-white">Recent Payments</h3>
                </div>
                {onNavigateSection && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('payments')}
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                  >
                    View All
                  </button>
                )}
              </div>
              <div className="mt-3 divide-y divide-white/5 text-xs">
                {recentPayments.length === 0 ? (
                  <p className="py-4 text-slate-400">No payments recorded yet.</p>
                ) : (
                  recentPayments.map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-white">
                          User #{p.userId} · {String(p.provider || '').toUpperCase()}
                        </p>
                        <p className="font-mono-num text-slate-400">{p.referenceKey}</p>
                      </div>
                      <span className="font-mono-num font-bold text-emerald-400">
                        {formatCurrency(p.amountCents)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {(activeTab === 'all' || activeTab === 'audit') && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <FileText className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-white">Admin Audit Logs</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-400">
                    No admin audit actions logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="p-3 font-mono-num text-slate-400">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3 text-white">{l.actorEmail}</td>
                    <td className="p-3 font-mono-num text-amber-300">{l.action}</td>
                    <td className="p-3 text-slate-300">
                      {l.entityType} #{l.entityId}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
