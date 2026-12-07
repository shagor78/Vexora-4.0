import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  DollarSign,
  Download,
  Film,
  Globe,
  Radio,
  RefreshCw,
  Server,
  Tv,
  Users,
} from 'lucide-react';
import { apiFetch, formatCurrency } from '../../services/api.ts';

function RevenueMiniChart({
  series,
}: {
  series: Array<{ date: string; label: string; revenueCents: number; count: number }>;
}) {
  const maxRev = Math.max(100, ...series.map((d) => d.revenueCents));
  const width = 560;
  const height = 160;
  const padX = 16;
  const padY = 14;
  const barW = Math.max(12, Math.floor((width - padX * 2) / Math.max(1, series.length)) - 6);

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height + 26}`} className="w-full min-w-[420px] h-44">
        <line x1={padX} y1={height} x2={width - padX} y2={height} stroke="currentColor" strokeOpacity="0.12" />
        {series.map((pt, idx) => {
          const x = padX + idx * ((width - padX * 2) / Math.max(1, series.length)) + 3;
          const barH = Math.max(4, Math.round((pt.revenueCents / maxRev) * (height - padY * 2)));
          const y = height - barH;
          return (
            <g key={pt.date}>
              <title>{`${pt.date}: ${formatCurrency(pt.revenueCents)} (${pt.count} payments)`}</title>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={4}
                className={pt.revenueCents > 0 ? 'fill-amber-500' : 'fill-slate-400/25'}
              />
              {idx % 2 === 0 && (
                <text
                  x={x + barW / 2}
                  y={height + 16}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px] font-mono-num"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function StreamDonutChart({
  breakdown,
}: {
  breakdown: Array<{ status: string; count: number }>;
}) {
  const total = breakdown.reduce((sum, x) => sum + x.count, 0) || 1;
  const colors: Record<string, string> = {
    healthy: '#10B981',
    degraded: '#F59E0B',
    offline: '#EF4444',
    unknown: '#64748B',
  };
  const radius = 44;
  const circ = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="14" />
        {breakdown.map((seg) => {
          const frac = seg.count / total;
          const dash = frac * circ;
          const curOffset = offset;
          offset += dash;
          if (seg.count === 0) return null;
          return (
            <circle
              key={seg.status}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={colors[seg.status] || '#64748B'}
              strokeWidth="14"
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={-curOffset}
              transform="rotate(-90 60 60)"
            />
          );
        })}
        <text x="60" y="57" textAnchor="middle" className="fill-current text-sm font-bold font-mono-num">
          {breakdown.reduce((s, x) => s + x.count, 0)}
        </text>
        <text x="60" y="72" textAnchor="middle" className="fill-slate-400 text-[9px]">
          Streams
        </text>
      </svg>
      <div className="flex-1 space-y-2 w-full">
        {breakdown.map((seg) => (
          <div key={seg.status} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 capitalize text-slate-300">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: colors[seg.status] || '#64748B' }}
              />
              {seg.status}
            </span>
            <span className="font-mono-num font-semibold text-white">
              {seg.count} ({Math.round((seg.count / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOverviewSection({ onNavigateSection }: { onNavigateSection: (s: string) => void }) {
  const [data, setData] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [charts, setCharts] = useState<any>(null);
  const [websites, setWebsites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiFetch('/api/admin/overview'),
      apiFetch('/api/admin/analytics').catch(() => null),
      apiFetch('/api/admin/analytics/charts').catch(() => null),
      apiFetch('/api/admin/websites').catch(() => ({ websites: [] })),
    ])
      .then(([ov, an, ch, ws]) => {
        setData(ov);
        setAnalytics(an);
        setCharts(ch);
        setWebsites(ws?.websites || []);
      })
      .catch((err) => setError(err?.message || 'Failed to load admin overview metrics'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    if (!analytics && !charts) return;
    const contentRows = analytics?.contentByType
      ? analytics.contentByType.map((r: any) => ['Content', r.contentType, r.count, `${r.views} views`])
      : (charts?.contentTypeCounts || []).map((r: any) => ['Content', r.type, r.count, `${r.views} views`]);
    const streamRows = (analytics?.streamStats || []).map((r: any) => [
      'Streams',
      r.healthStatus,
      r.count,
      `${r.avgResponseMs}ms avg`,
    ]);
    const subRows = (analytics?.subsByPkg || []).map((r: any) => [
      'Subscriptions',
      r.packageName,
      r.count,
      formatCurrency(r.revenueCents),
    ]);
    const rows = [['Metric Group', 'Label', 'Count', 'Secondary'], ...contentRows, ...streamRows, ...subRows];
    const csv = rows
      .map((r: unknown[]) => r.map((x: unknown) => `"${String(x).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ott-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-28 rounded-xl" />
          ))}
        </div>
        <div className="skeleton-shimmer h-64 rounded-xl" />
      </div>
    );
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

  const kpis = data?.kpis || {};
  const cards = [
    { label: 'Total Revenue', value: formatCurrency(kpis.totalRevenueCents || 0), icon: DollarSign, target: 'payments' },
    { label: 'Active Subscriptions', value: String(kpis.activeSubscriptions || 0), icon: Users, target: 'subscriptions' },
    { label: 'Live TV Channels', value: `${kpis.totalChannels || 0} (${kpis.healthyStreams || 0}/${kpis.totalStreams || 0} OK)`, icon: Tv, target: 'live-tv' },
    { label: 'Catalog Titles', value: String(kpis.totalContents || 0), icon: Film, target: 'movies' },
    { label: 'Connected Websites', value: String(websites.length || 1), icon: Globe, target: 'websites' },
    { label: 'Registered Users', value: String(kpis.totalUsers || 0), icon: Users, target: 'users' },
    { label: 'Active Streams', value: String(kpis.totalStreams || 0), icon: Radio, target: 'streams' },
    { label: 'System Health', value: 'Monitor Server', icon: Server, target: 'monitoring' },
  ];

  const maxCatCount = Math.max(1, ...(charts?.contentTypeCounts || []).map((c: any) => c.count));
  const maxLang = Math.max(1, ...(charts?.topLanguages || []).map((l: any) => l.count));
  const catalogRows =
    analytics?.contentByType?.length > 0
      ? analytics.contentByType.map((r: any) => ({
          type: r.contentType,
          count: Number(r.count || 0),
          views: Number(r.views || 0),
        }))
      : charts?.contentTypeCounts || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onNavigateSection(c.target)}
            className="rounded-xl border border-white/10 bg-[#10141E] p-5 text-left transition-colors hover:border-amber-400/50"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{c.label}</span>
              <c.icon className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-white font-mono-num">{c.value}</p>
          </button>
        ))}
      </div>

      {/* Integrated Reports & Analytics Section */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="font-display text-base font-bold text-white">Reports &amp; Analytics</h2>
          <p className="text-xs text-slate-400">
            Real-time revenue, viewership, language spread, and HLS stream health telemetry
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#10141E] px-3 text-xs font-semibold text-white hover:bg-white/5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-[#10141E] px-3.5 text-xs font-semibold text-white hover:bg-white/5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      {charts && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#10141E] p-5 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-sm font-bold text-white">Revenue Trend (Last 14 Days)</h3>
                <p className="text-[11px] text-slate-400">Completed payment receipts across active plans &amp; wallets</p>
              </div>
              <span className="font-mono-num text-xs font-semibold text-emerald-400">
                {formatCurrency(charts?.totals?.totalRevenueCents ?? kpis.totalRevenueCents ?? 0)} total
              </span>
            </div>
            <div className="mt-4">
              <RevenueMiniChart series={charts.revenueSeries || []} />
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Activity className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-bold text-white">Stream Status Donut</h3>
            </div>
            <div className="mt-4">
              <StreamDonutChart breakdown={charts.streamBreakdown || []} />
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-amber-400" />
              <h3 className="font-display text-sm font-bold text-white">Catalog Distribution &amp; Views</h3>
            </div>
            <span className="text-[11px] font-mono-num text-slate-400">
              {catalogRows.reduce((sum: number, r: any) => sum + Number(r.count || 0), 0)} total
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {catalogRows.map((row: any) => (
              <div key={row.type} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold capitalize text-white">{row.type}</span>
                  <span className="font-mono-num text-slate-300">
                    {row.count} titles · <span className="text-amber-400">{row.views} views</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${Math.max(4, Math.round((row.count / maxCatCount) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Globe className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-sm font-bold text-white">Catalog Languages Breakdown</h3>
          </div>
          <div className="mt-4 space-y-3">
            {(charts?.topLanguages || []).map((row: any) => (
              <div key={row.language} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white">{row.language}</span>
                  <span className="font-mono-num text-slate-300">{row.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${Math.max(4, Math.round((row.count / maxLang) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(analytics?.topContent || []).length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
          <h3 className="border-b border-white/10 pb-3 font-display text-sm font-bold text-white">
            Top Performing Titles
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {analytics.topContent.map((item: any) => (
              <div key={item.id} className="rounded-lg border border-white/10 bg-[#0A0D14] p-3">
                <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-1 font-mono-num text-xs text-slate-400 capitalize">
                  {item.contentType} · {item.viewCount} views
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAnalyticsSection() {
  const [data, setData] = useState<any>(null);
  const [charts, setCharts] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiFetch('/api/admin/analytics'),
      apiFetch('/api/admin/analytics/charts'),
    ])
      .then(([an, ch]) => {
        setData(an);
        setCharts(ch);
      })
      .catch((err) => setError(err?.message || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Metric Group', 'Label', 'Count', 'Secondary'],
      ...(data.contentByType || []).map((r: any) => ['Content', r.contentType, r.count, `${r.views} views`]),
      ...(data.streamStats || []).map((r: any) => ['Streams', r.healthStatus, r.count, `${r.avgResponseMs}ms avg`]),
      ...(data.subsByPkg || []).map((r: any) => ['Subscriptions', r.packageName, r.count, formatCurrency(r.revenueCents)]),
    ];
    const csv = rows
      .map((r: unknown[]) => r.map((x: unknown) => `"${String(x).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ott-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="skeleton-shimmer h-72 rounded-xl" />;
  if (error) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-xs text-red-200">
        <span>{error}</span>
        <button type="button" onClick={load} className="rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-white">
          Retry
        </button>
      </div>
    );
  }

  const maxLang = Math.max(1, ...(charts?.topLanguages || []).map((l: any) => l.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">Platform Analytics & Telemetry Reports</h2>
          <p className="text-xs text-slate-400">Real-time revenue, viewership, language spread, and HLS stream health</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-[#10141E] px-3.5 text-xs font-semibold text-white hover:bg-white/5"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-sm font-bold text-white">Revenue Trend (Last 14 Days)</h3>
            <span className="font-mono-num text-xs font-semibold text-emerald-400">
              {formatCurrency(charts?.totals?.totalRevenueCents || 0)} total
            </span>
          </div>
          <div className="mt-4">
            <RevenueMiniChart series={charts?.revenueSeries || []} />
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h3 className="font-display text-sm font-bold text-white">Stream Status Donut</h3>
          </div>
          <div className="mt-4">
            <StreamDonutChart breakdown={charts?.streamBreakdown || []} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <BarChart3 className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-white">Catalog & Views by Category</h3>
          </div>
          <table className="mt-3 w-full text-left text-xs">
            <thead className="text-slate-400">
              <tr>
                <th className="py-2">Type</th>
                <th className="py-2 text-right">Titles</th>
                <th className="py-2 text-right">Total Views</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(data?.contentByType || []).map((row: any) => (
                <tr key={row.contentType}>
                  <td className="py-2.5 font-semibold capitalize text-white">{row.contentType}</td>
                  <td className="py-2.5 text-right font-mono-num text-slate-300">{row.count}</td>
                  <td className="py-2.5 text-right font-mono-num text-amber-400">{row.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Globe className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-sm font-bold text-white">Catalog Languages Breakdown</h3>
          </div>
          <div className="mt-4 space-y-3">
            {(charts?.topLanguages || []).map((row: any) => (
              <div key={row.language} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white">{row.language}</span>
                  <span className="font-mono-num text-slate-300">{row.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${Math.max(4, Math.round((row.count / maxLang) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#10141E] p-5">
        <h3 className="border-b border-white/10 pb-3 font-display text-sm font-bold text-white">
          Top Performing Titles
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(data?.topContent || []).map((item: any) => (
            <div key={item.id} className="rounded-lg border border-white/10 bg-[#0A0D14] p-3">
              <p className="truncate text-sm font-semibold text-white">{item.title}</p>
              <p className="mt-1 font-mono-num text-xs text-slate-400 capitalize">
                {item.contentType} · {item.viewCount} views
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
