import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clapperboard,
  FolderTree,
  GripVertical,
  Layers,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../../services/api.ts';

export function AdminCategoriesGenresSection() {
  const [tab, setTab] = useState<'vod' | 'channel'>('vod');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'movie' | 'drama' | 'series' | 'sports'>('all');
  const [vodCats, setVodCats] = useState<any[]>([]);
  const [chCats, setChCats] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [contentType, setContentType] = useState('all');
  const [categoryType, setCategoryType] = useState('genre');
  const [language, setLanguage] = useState('All');
  const [position, setPosition] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const load = async () => {
    setError(null);
    try {
      const [v, c] = await Promise.all([
        apiFetch('/api/admin/content-categories'),
        apiFetch('/api/admin/channel-categories'),
      ]);
      const nextVod = [...(v.categories || [])].sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
      );
      const nextCh = [...(c.categories || [])].sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
      );
      setVodCats(nextVod);
      setChCats(nextCh);
      return { nextVod, nextCh };
    } catch (err: any) {
      setError(err?.message || 'Failed to load categories');
      return null;
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleRows = useMemo(() => {
    if (tab === 'channel') return chCats;
    if (scopeFilter === 'all') return vodCats;
    return vodCats.filter((c) => c.contentType === 'all' || c.contentType === scopeFilter);
  }, [tab, chCats, vodCats, scopeFilter]);

  useEffect(() => {
    if (!editing) {
      setPosition(String(visibleRows.length + 1));
    }
  }, [visibleRows.length, editing, tab, scopeFilter]);

  const resetForm = (nextLength?: number) => {
    setEditing(null);
    setName('');
    setSlug('');
    setContentType(scopeFilter !== 'all' ? scopeFilter : 'all');
    setCategoryType('genre');
    setLanguage('All');
    setIsActive(true);
    setPosition(String((nextLength ?? visibleRows.length) + 1));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Category name is required.');
      return;
    }
    const parsedPos = Math.max(1, Math.round(Number(position) || 1));
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (tab === 'vod') {
        const payload: Record<string, unknown> = {
          name: trimmedName,
          contentType,
          language: language.trim() || 'All',
          sortOrder: parsedPos,
          isActive,
          positionScope: scopeFilter,
        };
        if (slug.trim()) payload.slug = slug.trim();

        if (editing) {
          await apiFetch(`/api/admin/content-categories/${editing.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
          setSuccessMsg(`Updated "${trimmedName}" at position #${parsedPos}. Storefront order synced.`);
        } else {
          await apiFetch('/api/admin/content-categories', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setSuccessMsg(`Created "${trimmedName}" at position #${parsedPos}.`);
        }
      } else {
        const payload: Record<string, unknown> = {
          name: trimmedName,
          categoryType,
          language: language.trim() || 'All',
          sortOrder: parsedPos,
          isActive,
        };
        if (slug.trim()) payload.slug = slug.trim();

        if (editing) {
          await apiFetch(`/api/admin/channel-categories/${editing.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
          setSuccessMsg(`Updated "${trimmedName}" at position #${parsedPos}. Live TV order synced.`);
        } else {
          await apiFetch('/api/admin/channel-categories', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setSuccessMsg(`Created "${trimmedName}" at position #${parsedPos}.`);
        }
      }
      const loaded = await load();
      const nextCount = loaded
        ? tab === 'vod'
          ? scopeFilter === 'all'
            ? loaded.nextVod.length
            : loaded.nextVod.filter((c) => c.contentType === 'all' || c.contentType === scopeFilter).length
          : loaded.nextCh.length
        : visibleRows.length;
      resetForm(nextCount);
    } catch (err: any) {
      setError(err?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const persistOrder = async (reorderedList: any[]) => {
    setReordering(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const endpoint =
        tab === 'vod' ? '/api/admin/content-categories/reorder' : '/api/admin/channel-categories/reorder';
      await apiFetch(endpoint, {
        method: 'PUT',
        body: JSON.stringify({ orderedIds: reorderedList.map((c) => c.id) }),
      });
      await load();
      setSuccessMsg('Category positions saved and applied to the website UI.');
    } catch (err: any) {
      setError(err?.message || 'Failed to save category order');
      await load();
    } finally {
      setReordering(false);
    }
  };

  const handleMoveStep = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= visibleRows.length) return;
    const list = [...visibleRows];
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    await persistOrder(list);
  };

  const handleDrop = async (targetId: number) => {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      return;
    }
    const list = [...visibleRows];
    const fromIdx = list.findIndex((c) => c.id === dragId);
    const toIdx = list.findIndex((c) => c.id === targetId);
    setDragId(null);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    await persistOrder(list);
  };

  const handleToggleActive = async (row: any) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const endpoint =
        tab === 'vod'
          ? `/api/admin/content-categories/${row.id}`
          : `/api/admin/channel-categories/${row.id}`;
      await apiFetch(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: row.isActive === false }),
      });
      await load();
      setSuccessMsg(
        `"${row.name}" is now ${row.isActive === false ? 'Active on website UI' : 'Hidden (Draft)'}.`
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update category status');
    }
  };

  const handleDelete = async (row: any) => {
    setError(null);
    setSuccessMsg(null);
    try {
      if (tab === 'vod') {
        await apiFetch(`/api/admin/content-categories/${row.id}`, { method: 'DELETE' });
      } else {
        await apiFetch(`/api/admin/channel-categories/${row.id}`, { method: 'DELETE' });
      }
      if (editing?.id === row.id) resetForm();
      await load();
      setSuccessMsg(`Deleted "${row.name}".`);
    } catch (err: any) {
      setError(err?.message || 'Failed to delete category');
    }
  };

  const startEdit = (row: any, idx: number) => {
    setError(null);
    setSuccessMsg(null);
    setEditing(row);
    setName(row.name || '');
    setSlug(row.slug || '');
    setContentType(row.contentType || 'all');
    setCategoryType(row.categoryType || 'genre');
    setLanguage(row.language || 'All');
    setPosition(String(idx + 1));
    setIsActive(row.isActive !== false);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">Categories &amp; Genres</h2>
          <p className="text-xs text-slate-400">
            Edit names, set exact Position numbers, or drag rows to control the exact order shown on the website UI.
          </p>
        </div>
        <div className="flex rounded-lg border border-white/10 bg-[#10141E] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('vod');
              setEditing(null);
              setName('');
              setSlug('');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`rounded-md px-3 py-1.5 font-semibold ${
              tab === 'vod' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            VOD Genres ({vodCats.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('channel');
              setEditing(null);
              setName('');
              setSlug('');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`rounded-md px-3 py-1.5 font-semibold ${
              tab === 'channel' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            Live TV Categories ({chCats.length})
          </button>
        </div>
      </div>

      {tab === 'vod' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
            View Section Order:
          </span>
          {(
            [
              { key: 'all', label: 'All VOD' },
              { key: 'movie', label: 'Movies' },
              { key: 'drama', label: 'Drama' },
              { key: 'series', label: 'Web Series' },
              { key: 'sports', label: 'Sports' },
            ] as const
          ).map((scope) => (
            <button
              key={scope.key}
              type="button"
              onClick={() => {
                setScopeFilter(scope.key);
                setEditing(null);
                setName('');
                setSlug('');
              }}
              className={`rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                scopeFilter === scope.key
                  ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-[#10141E] text-slate-400 hover:text-white'
              }`}
            >
              {scope.label}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      <form
        ref={formRef}
        onSubmit={handleSave}
        className={`flex flex-wrap items-end gap-3 rounded-xl border p-4 transition-colors ${
          editing
            ? 'border-amber-500/50 bg-[#131826]'
            : 'border-white/10 bg-[#10141E]'
        }`}
      >
        <div className="flex-1 min-w-[180px]">
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            {editing ? `Edit "${editing.name}"` : 'New Category / Genre Name'}
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tab === 'vod' ? 'Action & Thriller' : 'International News'}
            className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
          />
        </div>

        <div className="w-40">
          <label className="mb-1 block text-xs font-semibold text-slate-300">Slug</label>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-from-name"
            className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
          />
        </div>

        {tab === 'vod' ? (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Content Scope</label>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              className="h-9 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            >
              <option value="all">All VOD</option>
              <option value="movie">Movies</option>
              <option value="drama">Drama</option>
              <option value="series">Web Series</option>
              <option value="sports">Sports</option>
            </select>
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Category Type</label>
            <select
              value={categoryType}
              onChange={(e) => setCategoryType(e.target.value)}
              className="h-9 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
            >
              <option value="genre">Genre</option>
              <option value="language">Language (Strict)</option>
              <option value="featured">Featured</option>
              <option value="general">General</option>
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Language</label>
          <input
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="h-9 w-24 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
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

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : editing ? 'Update' : 'Add Category'}</span>
        </button>

        {editing && (
          <button
            type="button"
            onClick={() => resetForm()}
            className="h-9 rounded-lg border border-white/15 px-3 text-xs text-slate-300 hover:bg-white/5"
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
              <th className="w-28 p-3">Position</th>
              <th className="p-3">Name</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Scope / Language</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visibleRows.map((c, idx) => {
              const isRowEditing = editing?.id === c.id;
              const active = c.isActive !== false;
              return (
                <tr
                  key={c.id}
                  draggable
                  onDragStart={() => setDragId(c.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(c.id)}
                  className={
                    isRowEditing
                      ? 'bg-amber-500/10'
                      : 'hover:bg-white/[0.02]'
                  }
                >
                  <td className="p-3 cursor-grab text-slate-500" title="Drag to reorder">
                    <GripVertical className="h-4 w-4" />
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <span className="inline-flex min-w-[30px] justify-center rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-amber-300">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={idx === 0 || reordering}
                        onClick={() => handleMoveStep(idx, -1)}
                        aria-label={`Move ${c.name} up`}
                        className="rounded border border-white/10 p-1 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === visibleRows.length - 1 || reordering}
                        onClick={() => handleMoveStep(idx, 1)}
                        aria-label={`Move ${c.name} down`}
                        className="rounded border border-white/10 p-1 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                  <td className="p-3 font-semibold text-white">
                    <div className="flex items-center gap-2">
                      <FolderTree className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{c.name}</span>
                    </div>
                  </td>
                  <td className="p-3 font-mono-num text-slate-400">{c.slug}</td>
                  <td className="p-3 text-slate-300 capitalize">
                    {c.contentType || c.categoryType || 'all'} · {c.language || 'All'}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(c)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-white/15 bg-white/5 text-slate-400'
                      }`}
                    >
                      {active ? 'Active' : 'Draft'}
                    </button>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => startEdit(c, idx)}
                      className="rounded border border-white/15 px-2.5 py-1 text-slate-200 hover:bg-white/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      className="rounded border border-red-500/30 px-2.5 py-1 text-red-400 hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminEpisodesManagerSection() {
  const [seriesList, setSeriesList] = useState<any[]>([]);
  const [selectedSeriesId, setSelectedSeriesId] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [seasonNum, setSeasonNum] = useState('1');
  const [seasonTitle, setSeasonTitle] = useState('Season 1');

  const [epSeasonId, setEpSeasonId] = useState<number>(0);
  const [epNum, setEpNum] = useState('1');
  const [epTitle, setEpTitle] = useState('');
  const [epHls, setEpHls] = useState('');
  const [epDuration, setEpDuration] = useState('45');
  const [epThumb, setEpThumb] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    apiFetch('/api/admin/series-tree')
      .then((d) => {
        const list = d.series || [];
        setSeriesList(list);
        if (list.length > 0 && !selectedSeriesId) {
          setSelectedSeriesId(list[0].id);
          if (list[0].seasons?.[0]) setEpSeasonId(list[0].seasons[0].id);
        }
      })
      .catch((err) => setError(err?.message || 'Failed to load series seasons & episodes'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentSeries = seriesList.find((s) => s.id === selectedSeriesId) || seriesList[0];

  const addSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSeries) return;
    await apiFetch(`/api/admin/contents/${currentSeries.id}/seasons`, {
      method: 'POST',
      body: JSON.stringify({
        seasonNumber: Number(seasonNum),
        title: seasonTitle,
        releaseYear: currentSeries.releaseYear || 2026,
      }),
    });
    load();
  };

  const addEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    const sid = epSeasonId || currentSeries?.seasons?.[0]?.id;
    if (!sid) {
      setError('Create a Season first before adding episodes.');
      return;
    }
    await apiFetch(`/api/admin/seasons/${sid}/episodes`, {
      method: 'POST',
      body: JSON.stringify({
        episodeNumber: Number(epNum),
        title: epTitle,
        hlsUrl: epHls,
        durationMinutes: Number(epDuration || 42),
        thumbnailUrl: epThumb || currentSeries?.backdropUrl || currentSeries?.posterUrl || '',
      }),
    });
    setEpTitle('');
    setEpHls('');
    load();
  };

  const uploadThumb = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
    setEpThumb(res.url);
  };

  if (loading && seriesList.length === 0) {
    return <div className="skeleton-shimmer h-64 rounded-xl" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-white">Seasons & Episodes Studio</h2>
          <p className="text-xs text-slate-400">
            Manage season ordering, episode playback manifests (.m3u8 / MP4), and episode thumbnails.
          </p>
        </div>
        <select
          value={currentSeries?.id || ''}
          onChange={(e) => {
            const id = Number(e.target.value);
            setSelectedSeriesId(id);
            const found = seriesList.find((x) => x.id === id);
            setEpSeasonId(found?.seasons?.[0]?.id || 0);
          }}
          className="h-10 rounded-lg border border-white/15 bg-[#10141E] px-3 text-xs font-semibold text-white sm:w-80"
        >
          {seriesList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({s.seasons?.length || 0} seasons)
            </option>
          ))}
        </select>
      </div>

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>}

      {currentSeries && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4">
            <form onSubmit={addSeason} className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-3">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
                Add New Season
              </h3>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={seasonNum}
                  onChange={(e) => setSeasonNum(e.target.value)}
                  className="h-9 w-20 rounded-lg border border-white/15 bg-[#0A0D14] px-2 text-xs text-white"
                  placeholder="#"
                />
                <input
                  required
                  value={seasonTitle}
                  onChange={(e) => setSeasonTitle(e.target.value)}
                  className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                  placeholder="Season Title"
                />
              </div>
              <button type="submit" className="h-9 w-full rounded-lg bg-amber-500 text-xs font-bold text-slate-950">
                Create Season
              </button>
            </form>

            <form onSubmit={addEpisode} className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-3">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
                Add Episode
              </h3>
              <select
                value={epSeasonId || currentSeries?.seasons?.[0]?.id || ''}
                onChange={(e) => setEpSeasonId(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-2 text-xs text-white"
              >
                {(currentSeries.seasons || []).map((s: any) => (
                  <option key={s.id} value={s.id}>
                    Season {s.seasonNumber}: {s.title}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={epNum}
                  onChange={(e) => setEpNum(e.target.value)}
                  placeholder="Ep #"
                  className="h-9 w-20 rounded-lg border border-white/15 bg-[#0A0D14] px-2 text-xs text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={epDuration}
                  onChange={(e) => setEpDuration(e.target.value)}
                  placeholder="Min"
                  className="h-9 w-24 rounded-lg border border-white/15 bg-[#0A0D14] px-2 text-xs text-white"
                />
                <input
                  required
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  placeholder="Episode Title"
                  className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
              </div>
              <input
                required
                value={epHls}
                onChange={(e) => setEpHls(e.target.value)}
                placeholder="https://.../episode.m3u8"
                className="h-9 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-xs text-white"
              />
              <div className="flex items-center gap-2">
                <input
                  value={epThumb}
                  onChange={(e) => setEpThumb(e.target.value)}
                  placeholder="Thumbnail URL (optional)"
                  className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-xs text-white"
                />
                <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-white/15 px-2.5 text-xs text-white">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadThumb(f);
                    }}
                  />
                </label>
              </div>
              <button type="submit" className="h-9 w-full rounded-lg bg-amber-500 text-xs font-bold text-slate-950">
                Add Episode
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-2">
            {(currentSeries.seasons || []).length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#10141E] p-6 text-xs text-slate-400">
                No seasons added yet for {currentSeries.title}. Create Season 1 on the left to add episodes.
              </div>
            ) : (
              currentSeries.seasons.map((season: any) => (
                <div key={season.id} className="rounded-xl border border-white/10 bg-[#10141E] p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-amber-400" />
                      <h4 className="font-display text-sm font-bold text-white">
                        Season {season.seasonNumber} — {season.title}
                      </h4>
                      <span className="text-xs text-slate-400">({season.episodes?.length || 0} episodes)</span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/seasons/${season.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="text-xs text-red-400 hover:underline"
                    >
                      Delete Season
                    </button>
                  </div>

                  {(season.episodes || []).length === 0 ? (
                    <p className="text-xs text-slate-400">No episodes in this season yet.</p>
                  ) : (
                    <div className="divide-y divide-white/5 text-xs">
                      {season.episodes.map((ep: any) => (
                        <div key={ep.id} className="flex items-center justify-between gap-3 py-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <Clapperboard className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate">
                                Ep {ep.episodeNumber}: {ep.title}
                              </p>
                              <p className="truncate font-mono-num text-[11px] text-slate-400">
                                {ep.durationMinutes}m · {ep.hlsUrl}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/episodes/${ep.id}`, { method: 'DELETE' });
                              load();
                            }}
                            className="shrink-0 text-red-400 hover:text-red-300"
                            aria-label="Delete episode"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
