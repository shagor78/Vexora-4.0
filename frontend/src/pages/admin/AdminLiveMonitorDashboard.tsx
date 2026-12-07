import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Lock,
  Play,
  Power,
  Radio,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Star,
  Tv,
  Users,
  Volume2,
  Video,
  XCircle,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../../services/api.ts';

interface MonitorConfig {
  enabled: boolean;
  autoFailoverEnabled: boolean;
  activeIntervalSec: number;
  standbyIntervalSec: number;
  deepProbeIntervalSec: number;
  hysteresisMargin: number;
  stabilityChecks: number;
  recoveryThreshold: number;
  cooldownSec: number;
  maxConcurrency: number;
  connectTimeoutMs: number;
  validationTimeoutMs: number;
  probeRetries: number;
}

interface DashboardStream {
  id: number;
  channelId: number;
  label: string;
  streamUrl: string;
  priority: number;
  configuredPriority?: number;
  effectivePriority?: number;
  configuredOrder: number;
  dynamicPriority: number;
  manualPriority: number;
  sourceIndex: number;
  displayName: string;
  isPrimaryLocked: boolean;
  isActive: boolean;
  healthStatus: 'healthy' | 'degraded' | 'offline' | 'unknown';
  canonicalHealthStatus?: 'HEALTHY' | 'DEGRADED' | 'DOWN' | 'UNKNOWN';
  monitorState: 'HEALTHY' | 'UNSTABLE' | 'OFFLINE' | 'CHECKING';
  healthScore: number;
  responseTimeMs: number | null;
  startupDelayMs: number | null;
  lastHttpStatus: number | null;
  lastError: string | null;
  sanitizedError: string | null;
  videoOk: boolean;
  audioOk: boolean;
  lastCheckedAt: string | null;
  lastTransitionAt?: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastRecoveryAt: string | null;
  cooldownUntil: string | null;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  failoverCount: number;
}

interface DashboardChannel {
  id: number;
  name: string;
  slug: string;
  channelNumber: number;
  logoUrl: string;
  isPublished: boolean;
  currentHealthStatus: 'healthy' | 'degraded' | 'offline' | 'unknown';
  monitorState: 'HEALTHY' | 'UNSTABLE' | 'OFFLINE' | 'CHECKING';
  activeStreamId: number | null;
  activeSourceName: string | null;
  autoFailoverEnabled: boolean;
  failoverCount: number;
  lastFailoverAt: string | null;
  lastCheckedAt: string | null;
  activeViewers: number;
  healthyCount: number;
  unstableCount: number;
  offlineCount: number;
  streams: DashboardStream[];
}

interface FailoverEventRow {
  id: number;
  channelId: number;
  channelName: string;
  fromStreamId: number | null;
  toStreamId: number | null;
  fromSourceName: string | null;
  toSourceName: string | null;
  triggerType: string;
  reason: string;
  fromScore: number | null;
  toScore: number | null;
  affectedSessions: number;
  createdAt: string;
}

interface HealthLogRow {
  id: number;
  channelId: number;
  streamId: number;
  channelName: string;
  sourceName: string;
  eventType: string;
  previousStatus: string;
  newStatus: string;
  responseTimeMs: number | null;
  httpStatus: number | null;
  isPlayableHls: boolean;
  details: string;
  checkedAt: string;
}

interface DashboardResponse {
  kpis: {
    totalChannels: number;
    totalSources: number;
    healthySources: number;
    unstableSources: number;
    offlineSources: number;
    activeSessions: number;
    autoFailoverCount: number;
    lastCheckAt: string | null;
    schedulerRunning: boolean;
  };
  resourceUsage: {
    memoryRssMb: number;
    heapUsedMb: number;
    cpuLoad1m: number;
    activeProbeWorkers: number;
  };
  config: MonitorConfig;
  channels: DashboardChannel[];
  recentFailovers: FailoverEventRow[];
  recentLogs: HealthLogRow[];
}

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 5) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

function StatusBadge({ state }: { state: string }) {
  const upper = String(state || '').toUpperCase();
  if (upper === 'HEALTHY') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        HEALTHY
      </span>
    );
  }
  if (upper === 'UNSTABLE' || upper === 'DEGRADED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-400">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
        DEGRADED
      </span>
    );
  }
  if (upper === 'OFFLINE' || upper === 'DOWN') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[10px] font-bold text-red-400">
        <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
        DOWN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[10px] font-bold text-slate-400">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      CHECKING
    </span>
  );
}

export function AdminLiveMonitorDashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [tab, setTab] = useState<'matrix' | 'history' | 'settings'>('matrix');
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'unstable' | 'offline'>('all');
  const [search, setSearch] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [expandedChannelIds, setExpandedChannelIds] = useState<Set<number>>(new Set());
  const [visibleLimit, setVisibleLimit] = useState(25);

  const [sweepBusy, setSweepBusy] = useState(false);
  const [retryingFailed, setRetryingFailed] = useState(false);
  const [testingChannelId, setTestingChannelId] = useState<number | null>(null);
  const [testingStreamId, setTestingStreamId] = useState<number | null>(null);
  const [settingPrimaryId, setSettingPrimaryId] = useState<number | null>(null);
  const [togglingChannelId, setTogglingChannelId] = useState<number | null>(null);
  const [togglingStreamId, setTogglingStreamId] = useState<number | null>(null);

  const [configDraft, setConfigDraft] = useState<MonitorConfig | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== 'all') params.set('status', statusFilter);
        if (search.trim()) params.set('search', search.trim());
        const res: DashboardResponse = await apiFetch(
          `/api/admin/live-monitor/dashboard?${params.toString()}`
        );
        setData(res);
        setConfigDraft((prev) => prev || res.config);
        // Auto-expand first 2 channels on initial load
        setExpandedChannelIds((prev) => {
          if (prev.size > 0 || res.channels.length === 0) return prev;
          return new Set(res.channels.slice(0, 2).map((c) => c.id));
        });
      } catch (err: any) {
        setError(err?.message || 'Failed to load Live TV monitoring dashboard');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter, search]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      loadDashboard(true);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadDashboard]);

  const toggleExpand = (channelId: number) => {
    setExpandedChannelIds((prev) => {
      const next = new Set(prev);
      if (next.has(channelId)) next.delete(channelId);
      else next.add(channelId);
      return next;
    });
  };

  const handleRunSweep = async () => {
    setSweepBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/streams/check-all', { method: 'POST' });
      setNotice(
        `Sweep completed: ${res.checkedCount} sources checked (${res.healthyCount} healthy, ${res.degradedCount} degraded, ${res.offlineCount} down).`
      );
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Full health sweep failed');
    } finally {
      setSweepBusy(false);
    }
  };

  const handleRetryFailedSources = async (channelId?: number) => {
    setRetryingFailed(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/live-monitor/retry-failed', {
        method: 'POST',
        body: JSON.stringify(channelId ? { channelId } : {}),
      });
      setNotice(
        res.retriedCount > 0
          ? `Retried ${res.retriedCount} failed source(s): ${res.recoveredCount} recovered, ${res.stillDownCount} still down.`
          : 'No failed or degraded sources needed retrying.'
      );
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to retry offline sources');
    } finally {
      setRetryingFailed(false);
    }
  };

  const handleUpdateConfiguredPriority = async (stream: DashboardStream, nextVal: number) => {
    const clean = Math.max(1, Math.round(nextVal || 1));
    const current = stream.configuredPriority || stream.manualPriority || stream.priority || 1;
    if (clean === current) return;
    try {
      await apiFetch(`/api/admin/streams/${stream.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ priority: clean }),
      });
      setNotice(`Updated configured priority for ${stream.displayName} to P${clean}.`);
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to update source priority');
    }
  };

  const handleTestChannel = async (channelId: number, channelName: string) => {
    setTestingChannelId(channelId);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch(`/api/admin/channels/${channelId}/test-streams`, {
        method: 'POST',
      });
      setNotice(
        res.failover?.switched
          ? `${channelName} tested — automatic failover activated.`
          : `${channelName} sources verified (${res.channelStatus}).`
      );
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || `Failed to test ${channelName}`);
    } finally {
      setTestingChannelId(null);
    }
  };

  const handleTestStream = async (streamId: number) => {
    setTestingStreamId(streamId);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch(`/api/admin/streams/${streamId}/test`, { method: 'POST' });
      setNotice(
        `Probe result: ${res.probe?.healthStatus?.toUpperCase()} (${res.probe?.responseTimeMs ?? 0}ms) — ${res.probe?.details || 'Checked'}`
      );
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Stream probe failed');
    } finally {
      setTestingStreamId(null);
    }
  };

  const handleSetPrimary = async (channelId: number, streamId: number, displayName: string) => {
    setSettingPrimaryId(streamId);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch(`/api/admin/channels/${channelId}/streams/${streamId}/set-primary`, {
        method: 'POST',
      });
      setNotice(
        `${displayName} locked as primary source (${res.affectedSessions || 0} active viewers notified).`
      );
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to set primary source');
    } finally {
      setSettingPrimaryId(null);
    }
  };

  const handleToggleAutoFailover = async (ch: DashboardChannel) => {
    setTogglingChannelId(ch.id);
    try {
      await apiFetch(`/api/admin/channels/${ch.id}/auto-failover`, {
        method: 'PATCH',
        body: JSON.stringify({ autoFailoverEnabled: !ch.autoFailoverEnabled }),
      });
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to update auto-failover');
    } finally {
      setTogglingChannelId(null);
    }
  };

  const handleToggleStreamActive = async (stream: DashboardStream) => {
    setTogglingStreamId(stream.id);
    try {
      await apiFetch(`/api/admin/streams/${stream.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !stream.isActive }),
      });
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to toggle source enabled state');
    } finally {
      setTogglingStreamId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configDraft) return;
    setSavingConfig(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/live-monitor/config', {
        method: 'PUT',
        body: JSON.stringify(configDraft),
      });
      setConfigDraft(res.config);
      setNotice('Live monitoring & failover thresholds updated and applied to scheduler.');
      await loadDashboard(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to save configuration');
    } finally {
      setSavingConfig(false);
    }
  };

  const visibleChannels = useMemo(
    () => (data?.channels || []).slice(0, visibleLimit),
    [data?.channels, visibleLimit]
  );

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-xl border border-white/10 bg-[#10141E]" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-white/10 bg-[#10141E]" />
      </div>
    );
  }

  const kpis = data?.kpis;
  const resUsage = data?.resourceUsage;

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="rounded-lg bg-white/10 px-3 py-1 font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] font-semibold text-emerald-200 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Channels / Sources</span>
            <Tv className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-white">
            {kpis?.totalChannels ?? 0}
            <span className="ml-1.5 text-xs font-normal text-slate-400">
              / {kpis?.totalSources ?? 0} src
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Healthy Sources</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-emerald-400">
            {kpis?.healthySources ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Degraded</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-amber-400">
            {kpis?.unstableSources ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Down</span>
            <XCircle className="h-4 w-4 text-red-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-red-400">
            {kpis?.offlineSources ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Viewers</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-white">
            {kpis?.activeSessions ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Auto Failovers</span>
            <Zap className="h-4 w-4 text-pink-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-white">
            {kpis?.autoFailoverCount ?? 0}
          </p>
        </div>
      </div>

      {/* Scheduler + Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#10141E] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-semibold text-white">
            <span
              className={`h-2 w-2 rounded-full ${
                kpis?.schedulerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
            Monitor Engine: {kpis?.schedulerRunning ? 'Running' : 'Idle'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Last sweep: {formatRelativeTime(kpis?.lastCheckAt)}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono-num text-slate-400">
            <Cpu className="h-3.5 w-3.5" />
            RAM {resUsage?.memoryRssMb ?? 0}MB · Workers {resUsage?.activeProbeWorkers ?? 0} · Load{' '}
            {resUsage?.cpuLoad1m ?? 0}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-amber-500"
            />
            <span>Auto-refresh (10s)</span>
          </label>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 px-3 font-semibold text-white hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={retryingFailed}
            onClick={() => handleRetryFailedSources()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retryingFailed ? 'animate-spin' : ''}`} />
            <span>{retryingFailed ? 'Retrying...' : 'Retry Failed Sources'}</span>
          </button>
          <button
            type="button"
            disabled={sweepBusy}
            onClick={handleRunSweep}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
          >
            <Activity className={`h-3.5 w-3.5 ${sweepBusy ? 'animate-spin' : ''}`} />
            <span>{sweepBusy ? 'Sweeping...' : 'Run Full Sweep'}</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab('matrix')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === 'matrix'
              ? 'bg-amber-500 text-slate-950'
              : 'border border-white/10 bg-[#10141E] text-slate-300 hover:bg-white/5'
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          <span>Channel & Source Matrix ({data?.channels.length ?? 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === 'history'
              ? 'bg-amber-500 text-slate-950'
              : 'border border-white/10 bg-[#10141E] text-slate-300 hover:bg-white/5'
          }`}
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Failover & Health History ({data?.recentFailovers.length ?? 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            tab === 'settings'
              ? 'bg-amber-500 text-slate-950'
              : 'border border-white/10 bg-[#10141E] text-slate-300 hover:bg-white/5'
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Monitor & Failover Config</span>
        </button>
      </div>

      {/* TAB 1: Channel & Source Matrix */}
      {tab === 'matrix' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'healthy', 'unstable', 'offline'] as const).map((st) => {
                const label = st === 'unstable' ? 'degraded' : st === 'offline' ? 'down' : st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setStatusFilter(st);
                      setVisibleLimit(25);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      statusFilter === st
                        ? 'bg-amber-500 text-slate-950'
                        : 'border border-white/10 bg-[#10141E] text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleLimit(25);
                }}
                placeholder="Search channel, source name, URL..."
                className="h-9 w-full rounded-lg border border-white/15 bg-[#10141E] pl-9 pr-3 text-xs text-white"
              />
            </div>
          </div>

          {visibleChannels.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#10141E] p-10 text-center text-xs text-slate-400">
              No channels match the current status filter.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleChannels.map((ch) => {
                const isExpanded = expandedChannelIds.has(ch.id);
                return (
                  <div
                    key={ch.id}
                    className="overflow-hidden rounded-xl border border-white/10 bg-[#10141E]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <button
                        type="button"
                        onClick={() => toggleExpand(ch.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <img
                          src={ch.logoUrl}
                          alt={ch.name}
                          className="h-9 w-9 shrink-0 rounded-full border border-white/15 bg-white object-contain p-0.5"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-bold text-white">{ch.name}</span>
                            <span className="font-mono-num text-[11px] text-slate-400">
                              CH {ch.channelNumber}
                            </span>
                            <StatusBadge state={ch.monitorState} />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                            <span>
                              Active:{' '}
                              <strong className="text-amber-300">
                                {ch.activeSourceName || 'Unassigned'}
                              </strong>
                            </span>
                            <span className="font-mono-num">
                              <span className="text-emerald-400">{ch.healthyCount} OK</span> ·{' '}
                              <span className="text-amber-400">{ch.unstableCount} Unstable</span> ·{' '}
                              <span className="text-red-400">{ch.offlineCount} Off</span>
                            </span>
                            {ch.activeViewers > 0 && (
                              <span className="font-mono-num text-sky-400">
                                {ch.activeViewers} watching
                              </span>
                            )}
                            {ch.failoverCount > 0 && (
                              <span className="font-mono-num text-pink-300">
                                {ch.failoverCount} failovers
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={togglingChannelId === ch.id}
                          onClick={() => handleToggleAutoFailover(ch)}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                            ch.autoFailoverEnabled
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/15 bg-white/5 text-slate-400'
                          }`}
                          title="Toggle automatic failover for this channel"
                        >
                          <Zap className="h-3 w-3" />
                          <span>Auto-Failover: {ch.autoFailoverEnabled ? 'ON' : 'OFF'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={testingChannelId === ch.id}
                          onClick={() => handleTestChannel(ch.id, ch.name)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                        >
                          <Play className="h-3 w-3" />
                          <span>
                            {testingChannelId === ch.id ? 'Testing...' : 'Test All Sources'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-white/10 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-white/10 bg-black/20 text-[11px] text-slate-400">
                            <tr>
                              <th className="p-3">Config / Effective</th>
                              <th className="p-3">Source & Upstream URL (Admin Only)</th>
                              <th className="p-3">Score</th>
                              <th className="p-3">Status</th>
                              <th className="p-3">Latency / Startup</th>
                              <th className="p-3">Media</th>
                              <th className="p-3">Checked / Transition</th>
                              <th className="p-3 text-right">Controls</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {ch.streams.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-4 text-center text-slate-400">
                                  No stream sources configured for this channel.
                                </td>
                              </tr>
                            ) : (
                              ch.streams.map((s) => {
                                const isActiveSource = ch.activeStreamId === s.id;
                                const isOffline = !s.isActive || s.healthStatus === 'offline';
                                const score = Math.max(0, Math.min(100, Math.round(s.healthScore || 0)));
                                const confPrio = s.configuredPriority || s.manualPriority || s.priority || 1;
                                const effPrio = s.effectivePriority || s.dynamicPriority || 1;
                                return (
                                  <tr
                                    key={s.id}
                                    className={`${
                                      isActiveSource ? 'bg-amber-500/[0.06]' : 'hover:bg-white/[0.02]'
                                    } ${!s.isActive ? 'opacity-55' : ''}`}
                                  >
                                    <td className="p-3 font-mono-num whitespace-nowrap">
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="number"
                                          min={1}
                                          defaultValue={confPrio}
                                          title="Configured Priority"
                                          aria-label={`Configured priority for ${s.displayName}`}
                                          onBlur={(e) =>
                                            handleUpdateConfiguredPriority(s, Number(e.target.value))
                                          }
                                          className="h-7 w-12 rounded border border-white/15 bg-[#0A0D14] px-1.5 text-center text-[11px] font-semibold text-white"
                                        />
                                        <span
                                          title="Effective Runtime Priority"
                                          className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                                            isOffline
                                              ? 'bg-red-500/15 text-red-400'
                                              : effPrio === 1
                                              ? 'bg-emerald-500/20 text-emerald-300'
                                              : 'bg-white/10 text-slate-200'
                                          }`}
                                        >
                                          {isOffline ? 'DOWN' : `Eff P${effPrio}`}
                                        </span>
                                        {s.isPrimaryLocked && (
                                          <span
                                            title="Admin locked primary"
                                            className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                                          >
                                            <Lock className="h-2.5 w-2.5" />
                                            Primary
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    <td className="p-3 max-w-md">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-white">
                                          {s.displayName}
                                        </span>
                                        {isActiveSource && (
                                          <span className="rounded bg-pink-500/20 px-1.5 py-0.5 text-[10px] font-bold text-pink-300">
                                            ACTIVE
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-0.5 truncate font-mono-num text-[11px] text-slate-400">
                                        {s.streamUrl}
                                      </p>
                                      {s.lastError && (
                                        <p className="mt-0.5 truncate text-[11px] text-red-400">
                                          {s.lastError}
                                        </p>
                                      )}
                                    </td>

                                    <td className="p-3 w-32">
                                      <div className="flex items-center gap-2">
                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                                          <div
                                            className={`h-full rounded-full ${
                                              score >= 70
                                                ? 'bg-emerald-400'
                                                : score >= 40
                                                ? 'bg-amber-400'
                                                : 'bg-red-500'
                                            }`}
                                            style={{ width: `${score}%` }}
                                          />
                                        </div>
                                        <span className="w-7 text-right font-mono-num text-[11px] font-bold text-white">
                                          {score}
                                        </span>
                                      </div>
                                    </td>

                                    <td className="p-3">
                                      <StatusBadge state={s.monitorState} />
                                    </td>

                                    <td className="p-3 font-mono-num text-[11px] text-slate-300 whitespace-nowrap">
                                      <div>{s.responseTimeMs ? `${s.responseTimeMs} ms` : '—'}</div>
                                      <div className="text-[10px] text-slate-500">
                                        Start: {s.startupDelayMs ? `${s.startupDelayMs} ms` : '—'}
                                      </div>
                                    </td>

                                    <td className="p-3 whitespace-nowrap">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          title="Video track"
                                          className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                            s.videoOk
                                              ? 'bg-emerald-500/15 text-emerald-300'
                                              : 'bg-white/5 text-slate-500'
                                          }`}
                                        >
                                          <Video className="h-3 w-3" />V
                                        </span>
                                        <span
                                          title="Audio track"
                                          className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                            s.audioOk
                                              ? 'bg-emerald-500/15 text-emerald-300'
                                              : 'bg-white/5 text-slate-500'
                                          }`}
                                        >
                                          <Volume2 className="h-3 w-3" />A
                                        </span>
                                      </div>
                                    </td>

                                    <td className="p-3 font-mono-num text-[11px] text-slate-400 whitespace-nowrap">
                                      <div>Check: {formatRelativeTime(s.lastCheckedAt)}</div>
                                      <div className="text-[10px] text-slate-500">
                                        Trans: {formatRelativeTime(s.lastTransitionAt)}
                                      </div>
                                      {s.lastFailureAt && (
                                        <div className="text-[10px] text-red-400/80">
                                          Fail: {formatRelativeTime(s.lastFailureAt)}
                                        </div>
                                      )}
                                    </td>

                                    <td className="p-3 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={testingStreamId === s.id}
                                          onClick={() => handleTestStream(s.id)}
                                          className="rounded border border-amber-400/40 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                                        >
                                          {testingStreamId === s.id ? 'Testing...' : 'Test'}
                                        </button>

                                        <button
                                          type="button"
                                          disabled={settingPrimaryId === s.id || isActiveSource && s.isPrimaryLocked}
                                          onClick={() =>
                                            handleSetPrimary(ch.id, s.id, s.displayName)
                                          }
                                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                                            s.isPrimaryLocked
                                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                              : 'border-white/15 text-white hover:bg-white/10'
                                          } disabled:opacity-50`}
                                          title="Set as Primary Active Source"
                                        >
                                          <Star className="h-3 w-3" />
                                          <span>
                                            {settingPrimaryId === s.id
                                              ? 'Saving...'
                                              : s.isPrimaryLocked
                                              ? 'Primary'
                                              : 'Set Primary'}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={togglingStreamId === s.id}
                                          onClick={() => handleToggleStreamActive(s)}
                                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                                            s.isActive
                                              ? 'border-white/15 text-slate-300 hover:bg-white/10'
                                              : 'border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                                          }`}
                                          title={s.isActive ? 'Disable source' : 'Enable source'}
                                        >
                                          <Power className="h-3 w-3" />
                                          <span>{s.isActive ? 'On' : 'Off'}</span>
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}

              {(data?.channels.length ?? 0) > visibleLimit && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 25)}
                    className="rounded-lg border border-white/15 bg-[#10141E] px-5 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    Show More Channels ({(data?.channels.length ?? 0) - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Failover & Health History */}
      {tab === 'history' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
            <h3 className="border-b border-white/10 pb-3 font-display text-sm font-bold text-white">
              Automatic & Manual Failover Events
            </h3>
            <div className="mt-3 max-h-[460px] overflow-y-auto divide-y divide-white/5 text-xs">
              {(data?.recentFailovers.length ?? 0) === 0 ? (
                <p className="py-8 text-center text-slate-400">
                  No failover switches recorded yet.
                </p>
              ) : (
                data?.recentFailovers.map((ev) => (
                  <div key={ev.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {ev.channelName}{' '}
                        <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-amber-300">
                          {ev.triggerType.replace('_', ' ')}
                        </span>
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {formatRelativeTime(ev.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-300">
                      <span className="text-red-300">{ev.fromSourceName || 'Initial'}</span> →{' '}
                      <span className="text-emerald-300 font-semibold">
                        {ev.toSourceName || 'Fallback'}
                      </span>
                      {ev.affectedSessions > 0 && (
                        <span className="ml-2 text-sky-400">
                          ({ev.affectedSessions} viewer{ev.affectedSessions === 1 ? '' : 's'} switched)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400">{ev.reason}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
            <h3 className="border-b border-white/10 pb-3 font-display text-sm font-bold text-white">
              Recent Probe & Error Timeline
            </h3>
            <div className="mt-3 max-h-[460px] overflow-y-auto divide-y divide-white/5 text-xs">
              {(data?.recentLogs.length ?? 0) === 0 ? (
                <p className="py-8 text-center text-slate-400">No health probe logs yet.</p>
              ) : (
                data?.recentLogs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-semibold text-white">
                        {log.channelName} · <span className="text-amber-300">{log.sourceName}</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-400">{log.details}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono-num">
                      <p className={log.isPlayableHls ? 'text-emerald-400' : 'text-red-400'}>
                        {log.previousStatus} → {log.newStatus}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {log.responseTimeMs ? `${log.responseTimeMs}ms · ` : ''}
                        {formatRelativeTime(log.checkedAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Settings */}
      {tab === 'settings' && configDraft && (
        <form
          onSubmit={handleSaveConfig}
          className="rounded-xl border border-white/10 bg-[#10141E] p-6 space-y-5 max-w-4xl"
        >
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Sliders className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-base font-bold text-white">
              Intelligent Monitor & Anti-Flapping Thresholds
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0A0D14] p-4 text-xs">
              <div>
                <p className="font-semibold text-white">Continuous Background Monitor</p>
                <p className="text-slate-400">Run scheduled active & standby stream probes</p>
              </div>
              <input
                type="checkbox"
                checked={configDraft.enabled}
                onChange={(e) => setConfigDraft({ ...configDraft, enabled: e.target.checked })}
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0A0D14] p-4 text-xs">
              <div>
                <p className="font-semibold text-white">Global Automatic Failover</p>
                <p className="text-slate-400">Switch active channel sources on outage</p>
              </div>
              <input
                type="checkbox"
                checked={configDraft.autoFailoverEnabled}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, autoFailoverEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold">
                Active Viewer Poll (sec)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={configDraft.activeIntervalSec}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, activeIntervalSec: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Standby Channel Poll (sec)
              </label>
              <input
                type="number"
                min={15}
                max={600}
                value={configDraft.standbyIntervalSec}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, standbyIntervalSec: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                FFprobe/FFmpeg Deep Check (sec)
              </label>
              <input
                type="number"
                min={30}
                max={1800}
                value={configDraft.deepProbeIntervalSec}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, deepProbeIntervalSec: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Max Concurrent Probes
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={configDraft.maxConcurrency}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, maxConcurrency: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Hysteresis Score Margin
              </label>
              <input
                type="number"
                min={5}
                max={50}
                value={configDraft.hysteresisMargin}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, hysteresisMargin: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Stability Checks Required
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={configDraft.stabilityChecks}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, stabilityChecks: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Offline Recovery Threshold
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={configDraft.recoveryThreshold}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, recoveryThreshold: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Failure Cooldown (sec)
              </label>
              <input
                type="number"
                min={10}
                max={600}
                value={configDraft.cooldownSec}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, cooldownSec: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Connect Timeout (ms)
              </label>
              <input
                type="number"
                min={1500}
                max={15000}
                step={250}
                value={configDraft.connectTimeoutMs ?? 5000}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, connectTimeoutMs: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Validation Timeout (ms)
              </label>
              <input
                type="number"
                min={1500}
                max={15000}
                step={250}
                value={configDraft.validationTimeoutMs ?? 6000}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, validationTimeoutMs: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold">
                Transient Probe Retries
              </label>
              <input
                type="number"
                min={0}
                max={2}
                value={configDraft.probeRetries ?? 1}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, probeRetries: Number(e.target.value) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#0A0D14] px-3 font-mono-num text-white"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-white/10 pt-4">
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-500 px-5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{savingConfig ? 'Saving...' : 'Save Monitor Settings'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
