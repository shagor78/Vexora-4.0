import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileText,
  GripVertical,
  Layers,
  Lock,
  Plus,
  Power,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AdminCategoryPicker } from '../../components/admin/AdminCategoryPicker.tsx';
import { apiFetch } from '../../services/api.ts';
import { ChannelCategory, LiveChannel } from '../../types/platform.ts';
import { matchesClientSearch } from '../../utils/search.ts';

type ModalStreamRow = {
  key: string;
  id?: number;
  label: string;
  streamUrl: string;
  healthStatus?: string;
  isPrimaryLocked?: boolean;
};

function makeModalStreamKey(): string {
  return `url-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseMultipleUrls(raw: string): string[] {
  return raw
    .split(/[\r\n,;]+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function AdminLiveTvSection() {
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [categories, setCategories] = useState<ChannelCategory[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [healthFilter, setHealthFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LiveChannel | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LiveChannel | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Bulk M3U Import modal state
  const [m3uModalOpen, setM3uModalOpen] = useState(false);
  const [m3uText, setM3uText] = useState('');
  const [m3uFileName, setM3uFileName] = useState('');
  const [m3uValidateUrls, setM3uValidateUrls] = useState(true);
  const [m3uOnlyValid, setM3uOnlyValid] = useState(true);
  const [m3uLoading, setM3uLoading] = useState(false);
  const [m3uError, setM3uError] = useState<string | null>(null);
  const [m3uPreview, setM3uPreview] = useState<{ summary: any; items: any[] } | null>(null);
  const [m3uReport, setM3uReport] = useState<any | null>(null);

  const [name, setName] = useState('');
  const [channelNumber, setChannelNumber] = useState('101');
  const [channelPosition, setChannelPosition] = useState('1');
  const [placeAfterChannelId, setPlaceAfterChannelId] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [country, setCountry] = useState('Global');
  const [language, setLanguage] = useState('English');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [showOnHomepage, setShowOnHomepage] = useState(true);
  const [showOnLiveTv, setShowOnLiveTv] = useState(true);
  const [selectedCatIds, setSelectedCatIds] = useState<number[]>([]);
  const [placementsText, setPlacementsText] = useState('homepage_live');
  const [streamRows, setStreamRows] = useState<ModalStreamRow[]>([]);
  const [bulkUrlsText, setBulkUrlsText] = useState('');
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError(null);
    Promise.all([apiFetch('/api/admin/channels'), apiFetch('/api/admin/channel-categories')])
      .then(([chData, catData]) => {
        const ordered = [...((chData.channels || []) as LiveChannel[])].sort(
          (a, b) =>
            (a.sortOrder ?? Number.MAX_SAFE_INTEGER) -
              (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
            a.channelNumber - b.channelNumber ||
            a.id - b.id
        );
        setChannels(ordered);
        setCategories(catData.categories || []);
      })
      .catch((err) => setError(err?.message || 'Failed to load Live TV channels'));
  };

  const sortedChannels = [...channels].sort(
    (a, b) =>
      (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
      a.channelNumber - b.channelNumber ||
      a.id - b.id
  );
  const rankMap = new Map<number, number>(sortedChannels.map((c, idx) => [c.id, idx + 1]));

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setChannelNumber(String(100 + channels.length + 1));
    setChannelPosition(String(sortedChannels.length + 1));
    setPlaceAfterChannelId('');
    setLogoUrl('');
    setDescription('');
    setCountry('Global');
    setLanguage('English');
    setIsFeatured(false);
    setIsPublished(true);
    setShowOnHomepage(true);
    setShowOnLiveTv(true);
    setSelectedCatIds(categories[0] ? [categories[0].id] : []);
    setPlacementsText('homepage_live');
    setStreamRows([{ key: makeModalStreamKey(), label: 'Source 1', streamUrl: '' }]);
    setBulkUrlsText('');
    setShowBulkBox(false);
    setModalOpen(true);
  };

  const openEdit = (ch: LiveChannel) => {
    setEditing(ch);
    setName(ch.name);
    setChannelNumber(String(ch.channelNumber));
    setChannelPosition(String(rankMap.get(ch.id) || ch.sortOrder || 1));
    setPlaceAfterChannelId('');
    setLogoUrl(ch.logoUrl);
    setDescription(ch.description || '');
    setCountry(ch.country || 'Global');
    setLanguage(ch.language || 'English');
    setIsFeatured(ch.isFeatured);
    setIsPublished(ch.isPublished);
    setShowOnHomepage(ch.showOnHomepage !== false);
    setShowOnLiveTv(ch.showOnLiveTv !== false);
    setSelectedCatIds(ch.categoryIds || ch.categories?.map((c) => c.id) || []);
    setPlacementsText((ch.placements || []).join(', '));
    const orderedExisting = [...(ch.streams || [])].sort(
      (a, b) =>
        (a.configuredOrder || a.priority || 0) - (b.configuredOrder || b.priority || 0) ||
        a.id - b.id
    );
    setStreamRows(
      orderedExisting.length > 0
        ? orderedExisting.map((s, idx) => ({
            key: `existing-${s.id}`,
            id: s.id,
            label: s.label || `Source ${idx + 1}`,
            streamUrl: s.streamUrl || '',
            healthStatus: s.healthStatus,
            isPrimaryLocked: s.isPrimaryLocked,
          }))
        : [{ key: makeModalStreamKey(), label: 'Source 1', streamUrl: '' }]
    );
    setBulkUrlsText('');
    setShowBulkBox(false);
    setModalOpen(true);
  };

  const handleAddEmptyUrlRow = () => {
    setStreamRows((prev) => [
      ...prev,
      {
        key: makeModalStreamKey(),
        label: `Source ${prev.length + 1}`,
        streamUrl: '',
      },
    ]);
  };

  const handleApplyBulkUrls = () => {
    const parsed = parseMultipleUrls(bulkUrlsText);
    if (parsed.length === 0) return;
    setStreamRows((prev) => {
      const cleanedPrev = prev.filter((r) => r.streamUrl.trim() !== '' || r.id);
      const existingSet = new Set(cleanedPrev.map((r) => r.streamUrl.trim()));
      const additions: ModalStreamRow[] = [];
      let nextIdx = cleanedPrev.length + 1;
      for (const url of parsed) {
        if (!existingSet.has(url)) {
          existingSet.add(url);
          additions.push({
            key: makeModalStreamKey(),
            label: `Source ${nextIdx}`,
            streamUrl: url,
          });
          nextIdx += 1;
        }
      }
      const nextList = [...cleanedPrev, ...additions];
      return nextList.length > 0
        ? nextList
        : [{ key: makeModalStreamKey(), label: 'Source 1', streamUrl: '' }];
    });
    setBulkUrlsText('');
    setShowBulkBox(false);
  };

  const handleMoveStreamRow = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= streamRows.length) return;
    setStreamRows((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleUploadLogo = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
      setLogoUrl(res.url);
    } catch (err: any) {
      setError(err?.message || 'Logo upload failed');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const placements = placementsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const combinedRows = [...streamRows];
      if (bulkUrlsText.trim()) {
        const seen = new Set(combinedRows.map((r) => r.streamUrl.trim()).filter(Boolean));
        for (const extraUrl of parseMultipleUrls(bulkUrlsText)) {
          if (!seen.has(extraUrl)) {
            seen.add(extraUrl);
            combinedRows.push({
              key: makeModalStreamKey(),
              label: `Source ${combinedRows.length + 1}`,
              streamUrl: extraUrl,
            });
          }
        }
      }

      const normalizedStreams = combinedRows
        .map((row) => ({
          id: row.id,
          label: row.label.trim(),
          streamUrl: row.streamUrl.trim(),
        }))
        .filter((row) => row.streamUrl.length > 0)
        .map((row, idx) => ({
          ...(row.id ? { id: row.id } : {}),
          label: row.label || `Source ${idx + 1}`,
          streamUrl: row.streamUrl,
          priority: idx + 1,
        }));

      const parsedPosition = Math.max(1, Math.round(Number(channelPosition) || 1));
      const payload: any = {
        name,
        channelNumber: Number(channelNumber),
        sortOrder: parsedPosition,
        logoUrl,
        description,
        country,
        language,
        isFeatured,
        isPublished,
        showOnHomepage,
        showOnLiveTv,
        categoryIds: selectedCatIds,
        placements,
        streams: normalizedStreams,
      };
      if (editing) {
        await apiFetch(`/api/admin/channels/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/channels', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err?.message || 'Failed to save channel');
    } finally {
      setSaving(false);
    }
  };

  const handleDropReorder = async (targetId: number) => {
    if (dragId === null || dragId === targetId) return;
    const list = [...channels];
    const fromIdx = list.findIndex((c) => c.id === dragId);
    const toIdx = list.findIndex((c) => c.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setChannels(list);
    setDragId(null);
    await apiFetch('/api/admin/channels/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds: list.map((c) => c.id) }),
    });
  };

  const handleM3uPreview = async () => {
    if (!m3uText.trim()) return;
    setM3uLoading(true);
    setM3uError(null);
    setM3uReport(null);
    try {
      const res = await apiFetch('/api/admin/channels/m3u/preview', {
        method: 'POST',
        body: JSON.stringify({
          playlistText: m3uText,
          validateUrls: m3uValidateUrls,
          onlyImportValid: m3uOnlyValid,
        }),
      });
      setM3uPreview(res);
    } catch (err: any) {
      setM3uError(err?.message || 'M3U preview failed');
    } finally {
      setM3uLoading(false);
    }
  };

  const handleM3uImport = async () => {
    if (!m3uText.trim()) return;
    setM3uLoading(true);
    setM3uError(null);
    try {
      const res = await apiFetch('/api/admin/channels/m3u/import', {
        method: 'POST',
        body: JSON.stringify({
          playlistText: m3uText,
          validateUrls: m3uValidateUrls,
          onlyImportValid: m3uOnlyValid,
        }),
      });
      setM3uReport(res.report);
      setM3uPreview(null);
      load();
    } catch (err: any) {
      setM3uError(err?.message || 'M3U import failed');
    } finally {
      setM3uLoading(false);
    }
  };

  const availableLanguages = Array.from(
    new Set(sortedChannels.map((c) => (c.language || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const filtered = sortedChannels.filter((c) => {
    if (
      !matchesClientSearch(search, c.name, [
        c.channelNumber,
        c.slug,
        c.description,
        c.language,
        c.country,
        ...(c.categories || []).flatMap((cat) => [cat.name, cat.slug]),
        ...(c.streams || []).map((s) => s.label),
      ])
    ) {
      return false;
    }
    if (categoryFilter !== 'all') {
      const hasCat = (c.categories || []).some((cat) => cat.slug === categoryFilter);
      if (!hasCat) return false;
    }
    if (languageFilter !== 'all') {
      if ((c.language || '').toLowerCase() !== languageFilter.toLowerCase()) return false;
    }
    if (healthFilter === 'pending') {
      if (c.streams.length > 0) return false;
    } else if (healthFilter === 'multi_source') {
      if (c.streams.length < 2) return false;
    } else if (healthFilter !== 'all') {
      if (c.currentHealthStatus !== healthFilter) return false;
    }
    return true;
  });

  const healthyCount = sortedChannels.filter((c) => c.currentHealthStatus === 'healthy').length;
  const offlineCount = sortedChannels.filter((c) => c.currentHealthStatus === 'offline').length;
  const pendingUrlCount = sortedChannels.filter((c) => c.streams.length === 0).length;
  const multiSourceCount = sortedChannels.filter((c) => c.streams.length >= 2).length;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedChannels = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Channels available for the "Place After Channel" helper inside the modal
  const placeAfterCandidates = sortedChannels.filter((c) => {
    if (editing && c.id === editing.id) return false;
    if (selectedCatIds.length === 0) return true;
    const catIds = c.categoryIds || c.categories?.map((cat) => cat.id) || [];
    return catIds.some((id) => selectedCatIds.includes(id));
  });
  const modalAfterOptions =
    placeAfterCandidates.length > 0
      ? placeAfterCandidates
      : sortedChannels.filter((c) => !editing || c.id !== editing.id);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={load} className="rounded bg-white/10 px-2.5 py-1 text-white">
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="rounded-xl border border-white/10 bg-[#10141E] px-3.5 py-2.5">
          <p className="text-[11px] text-slate-400">Total Channels</p>
          <p className="mt-0.5 font-mono-num text-base font-bold text-white">{channels.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/20 bg-[#10141E] px-3.5 py-2.5">
          <p className="text-[11px] text-slate-400">Healthy</p>
          <p className="mt-0.5 font-mono-num text-base font-bold text-emerald-400">{healthyCount}</p>
        </div>
        <div className="rounded-xl border border-sky-500/20 bg-[#10141E] px-3.5 py-2.5">
          <p className="text-[11px] text-slate-400">Multi-Source (2+)</p>
          <p className="mt-0.5 font-mono-num text-base font-bold text-sky-300">{multiSourceCount}</p>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-[#10141E] px-3.5 py-2.5">
          <p className="text-[11px] text-slate-400">Pending URL</p>
          <p className="mt-0.5 font-mono-num text-base font-bold text-amber-300">{pendingUrlCount}</p>
        </div>
        <div className="rounded-xl border border-red-500/20 bg-[#10141E] px-3.5 py-2.5">
          <p className="text-[11px] text-slate-400">Offline</p>
          <p className="mt-0.5 font-mono-num text-base font-bold text-red-400">{offlineCount}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search channels by name or number..."
            className="h-10 w-full rounded-lg border border-white/10 bg-[#10141E] px-3 text-sm text-white sm:w-64"
          />
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-white/10 bg-[#10141E] px-3 text-xs text-white"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by language"
            value={languageFilter}
            onChange={(e) => {
              setLanguageFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-white/10 bg-[#10141E] px-3 text-xs text-white"
          >
            <option value="all">All Languages</option>
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by stream status"
            value={healthFilter}
            onChange={(e) => {
              setHealthFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-white/10 bg-[#10141E] px-3 text-xs text-white"
          >
            <option value="all">All Health States</option>
            <option value="healthy">Healthy</option>
            <option value="degraded">Degraded</option>
            <option value="offline">Offline</option>
            <option value="pending">Pending URL</option>
            <option value="multi_source">Multi-Source (2+)</option>
          </select>
          <span className="hidden text-xs text-slate-400 font-mono-num sm:inline">
            {filtered.length} shown
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setM3uError(null);
              setM3uPreview(null);
              setM3uReport(null);
              setM3uModalOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            <Upload className="h-4 w-4 text-amber-400" />
            <span>Import M3U Playlist</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            <span>Add Channel</span>
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-400">
        Drag rows by the grip handle to set manual channel order on the customer storefront.
      </p>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400">
            <tr>
              <th className="w-20 p-3">Position</th>
              <th className="p-3">Channel</th>
              <th className="p-3">Categories</th>
              <th className="p-3">Tier</th>
              <th className="p-3">Streams</th>
              <th className="p-3">Health</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {pagedChannels.map((ch, idx) => {
              const posNum = rankMap.get(ch.id) || ch.sortOrder || idx + 1;
              return (
              <tr
                key={ch.id}
                draggable
                onDragStart={() => setDragId(ch.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(ch.id)}
                className="hover:bg-white/[0.02]"
              >
                <td className="p-3 cursor-grab text-slate-400">
                  <div className="inline-flex items-center gap-1.5">
                    <GripVertical className="h-4 w-4 text-slate-500" />
                    <span className="font-mono-num text-[11px] font-semibold text-amber-300">#{posNum}</span>
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={ch.logoUrl}
                      alt={ch.name}
                      className="h-9 w-9 rounded-full border border-white/15 bg-white p-0.5 object-contain"
                    />
                    <div>
                      <p className="font-semibold text-white">{ch.name}</p>
                      <p className="font-mono-num text-[11px] text-slate-400">
                        Pos #{posNum} · CH {ch.channelNumber}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-slate-300">
                  {ch.categories?.map((c) => c.name).join(', ') || 'Uncategorized'}
                </td>
                <td className="p-3">
                  {ch.isFeatured ? (
                    <span className="rounded-full bg-gradient-to-r from-[#9333EA]/30 to-[#EC4899]/30 border border-pink-500/40 px-2 py-0.5 text-[11px] font-semibold text-pink-200">
                      Premium
                    </span>
                  ) : (
                    <span className="text-slate-400">Free</span>
                  )}
                </td>
                <td className="p-3 font-mono-num">
                  {ch.streams.length > 0 ? (
                    <span className="text-white">{ch.streams.length} URLs</span>
                  ) : (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                      Pending URL
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <span
                    className={`font-semibold capitalize ${
                      ch.currentHealthStatus === 'healthy'
                        ? 'text-emerald-400'
                        : ch.currentHealthStatus === 'degraded'
                        ? 'text-amber-400'
                        : ch.currentHealthStatus === 'offline'
                        ? 'text-red-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {ch.currentHealthStatus}
                  </span>
                </td>
                <td className="p-3">
                  <span className={ch.isPublished ? 'text-emerald-400' : 'text-slate-500'}>
                    {ch.isPublished ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(ch)}
                      className="rounded border border-white/15 px-2.5 py-1 text-xs text-white hover:bg-white/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ch)}
                      className="rounded border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length} channels
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-white hover:bg-white/10 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-mono-num text-white">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-white hover:bg-white/10 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">Delete Live Channel?</h3>
            <p className="text-xs text-slate-300">
              Are you sure you want to delete <span className="font-semibold text-white">{deleteTarget.name}</span> and all of its HLS stream sources? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-lg border border-white/15 px-4 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/channels/${deleteTarget.id}`, { method: 'DELETE' });
                  setDeleteTarget(null);
                  load();
                }}
                className="h-9 rounded-lg bg-red-500 px-4 text-xs font-bold text-white hover:bg-red-400"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-white">
              {editing ? `Edit Channel: ${editing.name}` : 'Create Live TV Channel'}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-slate-300">Channel Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Channel Number <span className="text-[11px] text-slate-500">(Remote #)</span>
                </label>
                <input
                  type="number"
                  required
                  value={channelNumber}
                  onChange={(e) => setChannelNumber(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Channel Position <span className="text-[11px] text-amber-300/90">(Display Order)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={channelPosition}
                  onChange={(e) => {
                    setChannelPosition(e.target.value);
                    setPlaceAfterChannelId('');
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-amber-400/40 bg-[#0A0D14] px-3 font-mono-num text-sm text-amber-200 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300">Channel Logo URL or Upload</label>
              <div className="mt-1 flex gap-2 items-center">
                {logoUrl && (
                  <img src={logoUrl} alt="" className="h-10 w-10 rounded-lg border border-white/10 object-cover" />
                )}
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="/uploads/... or SVG/image URL"
                  className="h-10 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadLogo(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <AdminCategoryPicker
              label="Categories (Multi-Assignment)"
              categories={categories}
              selectedIds={selectedCatIds}
              onChange={setSelectedCatIds}
            />

            <div className="rounded-xl border border-amber-400/20 bg-[#0A0D14]/80 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="place-after-channel" className="text-xs font-medium text-slate-200">
                  Place After Channel <span className="text-[11px] text-slate-400">(auto-sets Channel Position)</span>
                </label>
                <span className="font-mono-num text-[11px] text-amber-300">
                  Active Position: #{Math.max(1, Math.round(Number(channelPosition) || 1))}
                </span>
              </div>
              <select
                id="place-after-channel"
                value={placeAfterChannelId}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlaceAfterChannelId(val);
                  if (!val) return;
                  if (val === '__FIRST__') {
                    setChannelPosition('1');
                    return;
                  }
                  const targetId = Number(val);
                  const targetRank = rankMap.get(targetId) || 1;
                  const curRank = editing ? rankMap.get(editing.id) || 0 : 0;
                  const nextPos = curRank > 0 && curRank < targetRank ? targetRank : targetRank + 1;
                  setChannelPosition(String(nextPos));
                }}
                className="h-9 w-full rounded-lg border border-white/15 bg-[#10141E] px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="">— Keep manual Position #{channelPosition} —</option>
                <option value="__FIRST__">Place at Top (Position #1)</option>
                {modalAfterOptions.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    After #{rankMap.get(candidate.id) || candidate.sortOrder} · {candidate.name} (CH{' '}
                    {candidate.channelNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300">
                Placements (comma-separated, e.g. homepage_live, sports_bar, featured_channels)
              </label>
              <input
                type="text"
                value={placementsText}
                onChange={(e) => setPlacementsText(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0A0D14] p-3 text-xs text-white"
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0A0D14]/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-white">List of URLs</span>
                  <span className="ml-2 font-mono-num text-[11px] text-slate-400">
                    ({streamRows.filter((r) => r.streamUrl.trim()).length} configured)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkBox((v) => !v)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{showBulkBox ? 'Hide Bulk Add' : 'Bulk Add URLs'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddEmptyUrlRow}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-500 px-3 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New</span>
                  </button>
                </div>
              </div>

              {showBulkBox && (
                <div className="space-y-2 rounded-lg border border-amber-400/30 bg-[#0A0D14] p-2.5">
                  <label className="block text-[11px] text-slate-300">
                    Paste multiple stream URLs (one per line or comma-separated)
                  </label>
                  <textarea
                    rows={4}
                    value={bulkUrlsText}
                    onChange={(e) => setBulkUrlsText(e.target.value)}
                    placeholder={'https://cdn1.example.com/live/master.m3u8\nhttps://cdn2.example.com/live/master.m3u8'}
                    className="w-full rounded-lg border border-white/15 bg-[#10141E] p-2.5 font-mono-num text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] text-slate-400">
                      {parseMultipleUrls(bulkUrlsText).length} URL(s) detected
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyBulkUrls}
                      disabled={parseMultipleUrls(bulkUrlsText).length === 0}
                      className="h-8 rounded-lg bg-amber-500 px-3 text-[11px] font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                    >
                      Add All URLs
                    </button>
                  </div>
                </div>
              )}

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {streamRows.length === 0 ? (
                  <p className="py-3 text-center text-xs text-slate-400">
                    No stream URLs yet. Click Add New or Bulk Add URLs to add sources.
                  </p>
                ) : (
                  streamRows.map((row, idx) => (
                    <div
                      key={row.key}
                      className="space-y-1.5 rounded-lg border border-white/10 bg-[#0A0D14] p-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[11px] font-semibold text-slate-400">
                            #{idx + 1}
                          </span>
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStreamRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                              );
                            }}
                            placeholder={`Source ${idx + 1}`}
                            aria-label={`Source ${idx + 1} label`}
                            className="h-7 w-32 rounded border border-white/15 bg-[#10141E] px-2 text-xs text-white"
                          />
                          {row.healthStatus && (
                            <span
                              className={`text-[11px] font-medium capitalize ${
                                row.healthStatus === 'healthy'
                                  ? 'text-emerald-400'
                                  : row.healthStatus === 'degraded'
                                  ? 'text-amber-400'
                                  : row.healthStatus === 'offline'
                                  ? 'text-red-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {row.healthStatus}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveStreamRow(idx, -1)}
                            title="Move Up"
                            aria-label={`Move source ${idx + 1} up`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/10 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === streamRows.length - 1}
                            onClick={() => handleMoveStreamRow(idx, 1)}
                            title="Move Down"
                            aria-label={`Move source ${idx + 1} down`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/10 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStreamRows((prev) => prev.filter((_, i) => i !== idx))
                            }
                            title="Remove URL"
                            aria-label={`Remove source ${idx + 1}`}
                            className="inline-flex h-7 items-center gap-1 rounded border border-red-500/30 px-2 text-[11px] text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={row.streamUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setStreamRows((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, streamUrl: val } : item))
                          );
                        }}
                        placeholder="https://.../master.m3u8"
                        aria-label={`Stream URL ${idx + 1}`}
                        className="h-9 w-full rounded border border-white/15 bg-[#10141E] px-2.5 font-mono-num text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  ))
                )}
              </div>

              {streamRows.length > 2 && (
                <button
                  type="button"
                  onClick={handleAddEmptyUrlRow}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 text-xs font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add New URL</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Language</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="English, Bangla, Hindi..."
                  className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Bangladesh, Global, India..."
                  className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-amber-500"
                />
                Published
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-amber-500"
                />
                Premium Channel (Crown Badge)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showOnHomepage}
                  onChange={(e) => setShowOnHomepage(e.target.checked)}
                  className="accent-amber-500"
                />
                Show on Homepage
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showOnLiveTv}
                  onChange={(e) => setShowOnLiveTv(e.target.checked)}
                  className="accent-amber-500"
                />
                Show on Live TV
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-lg border border-white/15 px-4 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded-lg bg-amber-500 px-5 text-xs font-bold text-slate-950"
              >
                {saving ? 'Saving...' : 'Save Channel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {m3uModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/15 bg-[#10141E] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Bulk M3U / Playlist Importer & Stream Validator
                </h3>
                <p className="text-xs text-slate-400">
                  Safely parses M3U playlists, validates streams, deduplicates existing channels, and creates a DB backup automatically before applying.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setM3uModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {m3uError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                {m3uError}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10">
                  <FileText className="h-4 w-4 text-amber-400" />
                  <span>{m3uFileName ? `Loaded: ${m3uFileName}` : 'Upload .m3u / .m3u8 / .txt file'}</span>
                  <input
                    type="file"
                    accept=".m3u,.m3u8,.txt"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setM3uFileName(f.name);
                      const text = await f.text();
                      setM3uText(text);
                      setM3uPreview(null);
                      setM3uReport(null);
                    }}
                  />
                </label>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m3uValidateUrls}
                      onChange={(e) => setM3uValidateUrls(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>Validate URLs live</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m3uOnlyValid}
                      onChange={(e) => setM3uOnlyValid(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>Skip offline/broken streams</span>
                  </label>
                </div>
              </div>

              <textarea
                rows={6}
                value={m3uText}
                onChange={(e) => setM3uText(e.target.value)}
                placeholder={'#EXTM3U\n#EXTINF:-1 group-title="Sports" tvg-logo="https://...",Channel Name\nhttps://example.com/live/playlist.m3u8'}
                className="w-full rounded-xl border border-white/15 bg-[#0A0D14] p-3 font-mono-num text-xs text-white focus:border-amber-400 focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={m3uLoading || !m3uText.trim()}
                  onClick={handleM3uPreview}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${m3uLoading ? 'animate-spin' : ''}`} />
                  <span>{m3uLoading ? 'Processing...' : 'Preview & Validate'}</span>
                </button>
                <button
                  type="button"
                  disabled={m3uLoading || !m3uText.trim()}
                  onClick={handleM3uImport}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Backup & Import Now</span>
                </button>
              </div>
            </div>

            {m3uPreview && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#0A0D14] p-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#10141E] p-2.5">
                    <span className="text-slate-400">Entries Found:</span>{' '}
                    <strong className="font-mono-num text-white">{m3uPreview.summary.totalEntries}</strong>
                  </div>
                  <div className="rounded-lg border border-emerald-500/25 bg-[#10141E] p-2.5">
                    <span className="text-slate-400">New Channels:</span>{' '}
                    <strong className="font-mono-num text-emerald-400">{m3uPreview.summary.newChannels}</strong>
                  </div>
                  <div className="rounded-lg border border-sky-500/25 bg-[#10141E] p-2.5">
                    <span className="text-slate-400">Merged URLs:</span>{' '}
                    <strong className="font-mono-num text-sky-300">{m3uPreview.summary.mergeAlternatives}</strong>
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-[#10141E] p-2.5">
                    <span className="text-slate-400">Dupes / Failed:</span>{' '}
                    <strong className="font-mono-num text-amber-300">
                      {m3uPreview.summary.duplicates} / {m3uPreview.summary.failedValidation + m3uPreview.summary.invalidOrUnsupported}
                    </strong>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-lg border border-white/10">
                  <table className="w-full text-left text-[11px]">
                    <thead className="sticky top-0 bg-[#10141E] text-slate-400">
                      <tr>
                        <th className="p-2">Channel</th>
                        <th className="p-2">Categories</th>
                        <th className="p-2">Action</th>
                        <th className="p-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {m3uPreview.items.slice(0, 150).map((it: any) => (
                        <tr key={`${it.index}-${it.cleanUrl}`}>
                          <td className="p-2 text-white font-medium">{it.cleanName}</td>
                          <td className="p-2 text-slate-300">{(it.categorySlugs || []).join(', ')}</td>
                          <td className="p-2 font-mono-num text-amber-300">{it.action}</td>
                          <td className="p-2 text-slate-300">
                            <span className={it.validation?.valid ? 'text-emerald-400' : 'text-red-400'}>
                              {it.validation?.status}
                            </span>{' '}
                            — {it.validation?.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {m3uReport && (
              <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-emerald-300">
                    Import Complete (Backup: {m3uReport.backupFile || 'Created'})
                  </h4>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg bg-[#10141E] p-2.5">
                    <p className="text-slate-400">New Channels Added</p>
                    <p className="font-mono-num text-base font-bold text-emerald-400">{m3uReport.newChannelsAdded}</p>
                  </div>
                  <div className="rounded-lg bg-[#10141E] p-2.5">
                    <p className="text-slate-400">Existing Channels Updated</p>
                    <p className="font-mono-num text-base font-bold text-sky-300">{m3uReport.existingChannelsUpdatedWithNewUrls}</p>
                  </div>
                  <div className="rounded-lg bg-[#10141E] p-2.5">
                    <p className="text-slate-400">New Streams Added</p>
                    <p className="font-mono-num text-base font-bold text-white">{m3uReport.newAlternativeStreamsAdded}</p>
                  </div>
                  <div className="rounded-lg bg-[#10141E] p-2.5">
                    <p className="text-slate-400">Duplicates Skipped</p>
                    <p className="font-mono-num text-base font-bold text-amber-300">{m3uReport.duplicatesSkipped}</p>
                  </div>
                </div>
                <p className="text-slate-300">
                  Bangla Channels Total: <strong>{m3uReport.banglaSummary?.totalBanglaChannelsAfter}</strong> | Sports Channels Total: <strong>{m3uReport.sportsSummary?.totalSportsChannelsAfter}</strong> | Validation Passed: <strong>{m3uReport.validationSummary?.passedCount}</strong> / {m3uReport.validationSummary?.checkedCount}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminChannelCategoriesSection() {
  const [categories, setCategories] = useState<ChannelCategory[]>([]);
  const [editing, setEditing] = useState<ChannelCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('All');
  const [categoryType, setCategoryType] = useState('genre');
  const [position, setPosition] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [dragId, setDragId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    apiFetch('/api/admin/channel-categories')
      .then((d) => {
        const sorted = [...(d.categories || [])].sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
        );
        setCategories(sorted);
        if (!editing) setPosition(String(sorted.length + 1));
      })
      .catch((err) => setError(err?.message || 'Failed to load channel categories'));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = (nextCount?: number) => {
    setEditing(null);
    setName('');
    setDescription('');
    setLanguage('All');
    setCategoryType('genre');
    setIsActive(true);
    setPosition(String((nextCount ?? categories.length) + 1));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const targetPos = Math.max(1, Math.round(Number(position) || 1));
      const payload = {
        name: name.trim(),
        description,
        language: language.trim() || 'All',
        categoryType,
        sortOrder: targetPos,
        isActive,
      };
      if (editing) {
        await apiFetch(`/api/admin/channel-categories/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/channel-categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      resetForm(categories.length + (editing ? 0 : 1));
      load();
    } catch (err: any) {
      setError(err?.message || 'Failed to save channel category');
    } finally {
      setSaving(false);
    }
  };

  const handleDropReorder = async (targetId: number) => {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      return;
    }
    const list = [...categories];
    const fromIdx = list.findIndex((c) => c.id === dragId);
    const toIdx = list.findIndex((c) => c.id === targetId);
    setDragId(null);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setCategories(list);
    try {
      await apiFetch('/api/admin/channel-categories/reorder', {
        method: 'PUT',
        body: JSON.stringify({ orderedIds: list.map((c) => c.id) }),
      });
      load();
    } catch (err: any) {
      setError(err?.message || 'Failed to reorder categories');
      load();
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>
      )}
      <form onSubmit={handleSave} className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#10141E] p-4">
        <div className="flex-1 min-w-[180px]">
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            {editing ? `Edit "${editing.name}"` : 'Category Name'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category name (e.g. Regional News)"
            className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Type</label>
          <select
            value={categoryType}
            onChange={(e) => setCategoryType(e.target.value)}
            className="h-9 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          >
            <option value="featured">Featured</option>
            <option value="language">Language (Strict)</option>
            <option value="genre">Genre</option>
            <option value="general">General</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Language</label>
          <input
            type="text"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            placeholder="All, Bangla, Hindi"
            className="h-9 w-28 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Position</label>
          <input
            type="number"
            min={1}
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className="h-9 w-20 rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Visibility</label>
          <select
            value={isActive ? 'active' : 'draft'}
            onChange={(e) => setIsActive(e.target.value === 'active')}
            className="h-9 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          >
            <option value="active">Active</option>
            <option value="draft">Draft (Hidden)</option>
          </select>
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="mb-1 block text-xs font-semibold text-slate-300">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-9 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 disabled:opacity-50"
        >
          {saving ? 'Saving...' : editing ? 'Update' : 'Add Category'}
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => resetForm()}
            className="h-9 rounded-lg border border-white/15 px-3 text-xs text-slate-300"
          >
            Cancel
          </button>
        )}
      </form>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-slate-400">
            <tr>
              <th className="w-10 p-3">Drag</th>
              <th className="w-20 p-3">Position</th>
              <th className="p-3">Name</th>
              <th className="p-3">Type</th>
              <th className="p-3">Language</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {categories.map((cat, idx) => (
              <tr
                key={cat.id}
                draggable
                onDragStart={() => setDragId(cat.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(cat.id)}
                className="hover:bg-white/[0.02]"
              >
                <td className="p-3 cursor-grab text-slate-500">
                  <GripVertical className="h-4 w-4" />
                </td>
                <td className="p-3 font-mono-num font-bold text-amber-300">#{idx + 1}</td>
                <td className="p-3 font-semibold text-white">{cat.name}</td>
                <td className="p-3 capitalize text-slate-300">{cat.categoryType}</td>
                <td className="p-3 text-amber-300 font-semibold">{cat.language}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/channel-categories/${cat.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isActive: !cat.isActive }),
                      });
                      load();
                    }}
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      cat.isActive
                        ? 'border-emerald-500/40 text-emerald-300'
                        : 'border-white/15 text-slate-400'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Draft'}
                  </button>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(cat);
                      setName(cat.name);
                      setDescription(cat.description || '');
                      setLanguage(cat.language || 'All');
                      setCategoryType(cat.categoryType || 'genre');
                      setPosition(String(idx + 1));
                      setIsActive(cat.isActive !== false);
                    }}
                    className="rounded border border-white/15 px-2.5 py-1 text-slate-200 hover:bg-white/10"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/channel-categories/${cat.id}`, { method: 'DELETE' });
                      load();
                    }}
                    className="rounded border border-red-500/30 px-2.5 py-1 text-red-400 hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminStreamManagementSection() {
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<number>(0);
  const [logs, setLogs] = useState<any[]>([]);
  const [label, setLabel] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [priority, setPriority] = useState('1');
  const [testingId, setTestingId] = useState<number | null>(null);
  const [sweepRunning, setSweepRunning] = useState(false);

  const load = () => {
    Promise.all([apiFetch('/api/admin/channels'), apiFetch('/api/admin/stream-health-logs')]).then(
      ([chData, logData]) => {
        const list: LiveChannel[] = chData.channels || [];
        setChannels(list);
        if (!selectedChannelId && list[0]) setSelectedChannelId(list[0].id);
        setLogs(logData.logs || []);
      }
    );
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [channelFilter, setChannelFilter] = useState('');
  const filteredStreamChannels = channels.filter(
    (c) =>
      !channelFilter.trim() ||
      c.name.toLowerCase().includes(channelFilter.toLowerCase()) ||
      String(c.channelNumber).includes(channelFilter)
  );
  const currentChannel =
    channels.find((c) => c.id === selectedChannelId) || filteredStreamChannels[0] || channels[0];

  const handleAddStream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentChannel || !streamUrl.trim()) return;
    await apiFetch(`/api/admin/channels/${currentChannel.id}/streams`, {
      method: 'POST',
      body: JSON.stringify({
        label: label.trim() || `Stream ${currentChannel.streams.length + 1}`,
        streamUrl: streamUrl.trim(),
        priority: Number(priority || currentChannel.streams.length + 1),
      }),
    });
    setLabel('');
    setStreamUrl('');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#10141E] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={channelFilter}
            onChange={(e) => {
              const q = e.target.value;
              setChannelFilter(q);
              const firstMatch = channels.find(
                (c) =>
                  !q.trim() ||
                  c.name.toLowerCase().includes(q.toLowerCase()) ||
                  String(c.channelNumber).includes(q)
              );
              if (firstMatch) setSelectedChannelId(firstMatch.id);
            }}
            placeholder="Filter channel..."
            className="h-10 w-48 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
          <label className="text-xs font-semibold text-slate-300">Select Channel:</label>
          <select
            value={currentChannel?.id || ''}
            onChange={(e) => setSelectedChannelId(Number(e.target.value))}
            className="h-10 max-w-xs rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-sm text-white"
          >
            {filteredStreamChannels.map((c) => (
              <option key={c.id} value={c.id}>
                CH {c.channelNumber} — {c.name} ({c.streams.length} streams)
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={sweepRunning}
          onClick={async () => {
            setSweepRunning(true);
            try {
              await apiFetch('/api/admin/streams/check-all', { method: 'POST' });
              load();
            } finally {
              setSweepRunning(false);
            }
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${sweepRunning ? 'animate-spin' : ''}`} />
          <span>{sweepRunning ? 'Probing All HLS Feeds...' : 'Run Full HLS Health Sweep'}</span>
        </button>
      </div>

      {currentChannel && (
        <form
          onSubmit={handleAddStream}
          className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#10141E] p-4 md:grid-cols-12"
        >
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Source Label (e.g. CDN Backup 7)"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white md:col-span-3"
          />
          <input
            type="url"
            required
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            placeholder="https://.../playlist.m3u8 (Unlimited streams supported)"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white md:col-span-6"
          />
          <input
            type="number"
            min={1}
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            placeholder="Priority"
            className="h-10 rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white md:col-span-1"
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-white/15 text-xs font-bold text-white hover:bg-white/25 md:col-span-2"
          >
            Add Stream URL
          </button>
        </form>
      )}

      {currentChannel && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10141E]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400">
              <tr>
                <th className="p-3">Priority / Rank</th>
                <th className="p-3">Label & HLS Manifest URL</th>
                <th className="p-3">Playable Health</th>
                <th className="p-3">Score</th>
                <th className="p-3">Latency</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {currentChannel.streams.map((s) => {
                const isActiveSource = currentChannel.activeStreamId === s.id;
                const score = Math.max(0, Math.min(100, Math.round(s.healthScore || 0)));
                return (
                <tr key={s.id} className={!s.isActive ? 'opacity-55' : ''}>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        defaultValue={s.configuredPriority || s.priority}
                        title="Configured Priority"
                        onBlur={async (e) => {
                          const nextP = Number(e.target.value);
                          const prevP = s.configuredPriority || s.priority;
                          if (nextP !== prevP) {
                            await apiFetch(`/api/admin/streams/${s.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ priority: nextP }),
                            });
                            load();
                          }
                        }}
                        className="h-8 w-16 rounded border border-white/15 bg-[#0A0D14] px-2 font-mono-num text-white"
                      />
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-slate-200">
                        {s.healthStatus === 'offline' || !s.isActive
                          ? 'DOWN'
                          : `Eff P${s.effectivePriority || s.dynamicPriority || s.priority}`}
                      </span>
                      {s.isPrimaryLocked && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          <Lock className="h-2.5 w-2.5" />
                          Primary
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3 max-w-md">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">{s.displayName || s.label}</p>
                      {isActiveSource && (
                        <span className="rounded bg-pink-500/20 px-1.5 py-0.5 text-[10px] font-bold text-pink-300">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="truncate font-mono-num text-[11px] text-slate-400">{s.streamUrl}</p>
                    {s.lastError && <p className="mt-0.5 text-[11px] text-red-400">{s.lastError}</p>}
                  </td>
                  <td className="p-3">
                    <span
                      className={`font-semibold uppercase text-[11px] ${
                        s.healthStatus === 'healthy'
                          ? 'text-emerald-400'
                          : s.healthStatus === 'degraded'
                          ? 'text-amber-400'
                          : s.healthStatus === 'offline'
                          ? 'text-red-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {s.canonicalHealthStatus ||
                        (s.healthStatus === 'offline'
                          ? 'DOWN'
                          : s.healthStatus === 'degraded'
                          ? 'DEGRADED'
                          : s.healthStatus === 'healthy'
                          ? 'HEALTHY'
                          : 'UNKNOWN')}
                    </span>
                  </td>
                  <td className="p-3 font-mono-num text-white">{score}/100</td>
                  <td className="p-3 font-mono-num text-slate-300">
                    {s.responseTimeMs ? `${s.responseTimeMs} ms` : '—'}
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={testingId === s.id}
                        onClick={async () => {
                          setTestingId(s.id);
                          try {
                            await apiFetch(`/api/admin/streams/${s.id}/test`, { method: 'POST' });
                            load();
                          } finally {
                            setTestingId(null);
                          }
                        }}
                        className="rounded border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-300 hover:bg-amber-500/20"
                      >
                        {testingId === s.id ? 'Probing...' : 'Test HLS'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(
                            `/api/admin/channels/${currentChannel.id}/streams/${s.id}/set-primary`,
                            { method: 'POST' }
                          );
                          load();
                        }}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-semibold ${
                          s.isPrimaryLocked
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/15 text-white hover:bg-white/10'
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        <span>{s.isPrimaryLocked ? 'Primary' : 'Set Primary'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/streams/${s.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isActive: !s.isActive }),
                          });
                          load();
                        }}
                        className="rounded border border-white/15 p-1.5 text-slate-300 hover:bg-white/10"
                        title={s.isActive ? 'Disable stream' : 'Enable stream'}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/streams/${s.id}`, { method: 'DELETE' });
                          load();
                        }}
                        className="rounded border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
        <h3 className="border-b border-white/10 pb-3 font-display text-sm font-bold text-white">
          Stream Health & Failover Logs (Hourly Monitor & Manual Probes)
        </h3>
        <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-white/5 text-xs">
          {logs.map((row: any) => (
            <div key={row.log.id} className="flex items-center justify-between gap-4 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold text-white">
                  {row.channelName || `Channel #${row.log.channelId}`} ·{' '}
                  <span className="text-amber-300">{row.streamLabel || `Stream #${row.log.streamId}`}</span> ·{' '}
                  <span className="capitalize">{row.log.eventType.replace('_', ' ')}</span>
                </p>
                <p className="truncate text-slate-400">{row.log.details}</p>
              </div>
              <div className="shrink-0 text-right font-mono-num">
                <p className={row.log.isPlayableHls ? 'text-emerald-400' : 'text-red-400'}>
                  {row.log.previousStatus} → {row.log.newStatus}
                </p>
                <p className="text-[11px] text-slate-500">
                  {row.log.responseTimeMs ? `${row.log.responseTimeMs}ms · ` : ''}
                  {new Date(row.log.checkedAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
