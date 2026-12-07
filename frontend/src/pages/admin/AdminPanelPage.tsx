import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Compass,
  CreditCard,
  DollarSign,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  FolderTree,
  Globe,
  Image as ImageIcon,
  Key,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  MonitorSmartphone,
  Moon,
  Package,
  Radio,
  Receipt,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sliders,
  Sun,
  Trophy,
  Tv,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSiteConfig } from '../../context/SiteConfigContext.tsx';
import { getActiveWebsiteId, setActiveWebsiteId, apiFetch } from '../../services/api.ts';
import { AdminAdvertisementsSection, AdminApiManagementSection } from './AdminAdsAndApi.tsx';
import {
  AdminPackagesSection,
  AdminPaymentsAndTransactionsSection,
  AdminSubscriptionsSection,
  AdminUsersSection,
  AdminWalletsSection,
} from './AdminBillingUsersModules.tsx';
import { AdminCategoriesGenresSection, AdminEpisodesManagerSection } from './AdminCatalogExtras.tsx';
import { AdminContentSection } from './AdminContentModules.tsx';
import { AdminExcelImportModule } from './AdminExcelImportModule.tsx';
import { AdminLayoutManagement } from './AdminLayoutManagement.tsx';
import { AdminLiveMonitorDashboard } from './AdminLiveMonitorDashboard.tsx';
import {
  AdminChannelCategoriesSection,
  AdminLiveTvSection,
  AdminStreamManagementSection,
} from './AdminLiveTvModules.tsx';
import { AdminMediaManagement } from './AdminMediaManagement.tsx';
import { AdminHeroSliderSection, AdminHomepageLayoutSection } from './AdminMerchandisingModules.tsx';
import { AdminNavigationManagement } from './AdminNavigationManagement.tsx';
import { AdminOverviewSection } from './AdminOverviewAnalytics.tsx';
import { AdminPageManagement } from './AdminPageManagement.tsx';
import {
  AdminAuditLogsSection,
  AdminDevicesSection,
  AdminNotificationsSection,
  AdminRolesSection,
  AdminSettingsSection,
} from './AdminSystemModules.tsx';
import {
  AdminDomainsSection,
  AdminMonitoringSection,
  AdminStreamingConfigSection,
  AdminWebsitesSection,
} from './AdminWebsitesMonitoring.tsx';

interface AdminPanelPageProps {
  section?: string;
  navigate: (path: string) => void;
}

const ADMIN_GROUPS = [
  {
    group: 'Overview',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    group: 'Content Catalog',
    items: [
      { key: 'movies', label: 'Movies', icon: Film },
      { key: 'series', label: 'Web Series', icon: Radio },
      { key: 'episodes', label: 'Seasons & Episodes', icon: Layers },
      { key: 'drama', label: 'Drama', icon: Clapperboard },
      { key: 'sports', label: 'Sports', icon: Trophy },
      { key: 'categories', label: 'Categories & Genres', icon: FolderTree },
      { key: 'excel-import', label: 'Excel / CSV Import', icon: FileSpreadsheet },
      { key: 'media', label: 'Media Library', icon: FolderOpen },
    ],
  },
  {
    group: 'IPTV & Streaming',
    items: [
      { key: 'live-tv', label: 'Live TV Channels', icon: Tv },
      { key: 'live-monitor', label: 'Live Monitor & Failover', icon: Radio },
      { key: 'channel-categories', label: 'Channel Categories', icon: FolderTree },
      { key: 'streams', label: 'Stream URLs & Health', icon: Activity },
      { key: 'streaming-config', label: 'Streaming Config', icon: Sliders },
    ],
  },
  {
    group: 'Appearance & Ads',
    items: [
      { key: 'hero-slider', label: 'Banners & Sliders', icon: ImageIcon },
      { key: 'homepage-layout', label: 'Homepage Builder', icon: LayoutGrid },
      { key: 'advertisements', label: 'Advertisements', icon: Megaphone },
      { key: 'pages', label: 'Pages & Content', icon: FileText },
      { key: 'navigation', label: 'Navigation Menu', icon: Compass },
      { key: 'layout-management', label: 'Layout Management', icon: LayoutGrid },
    ],
  },
  {
    group: 'Audience & Billing',
    items: [
      { key: 'users', label: 'Users & Customers', icon: Users },
      { key: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
      { key: 'packages', label: 'Packages & Pricing', icon: Package },
      { key: 'payments', label: 'Payments', icon: DollarSign },
      { key: 'wallets', label: 'Wallets', icon: Wallet },
      { key: 'transactions', label: 'Transactions', icon: Receipt },
    ],
  },
  {
    group: 'Infrastructure & Settings',
    items: [
      { key: 'monitoring', label: 'Server Monitoring', icon: Server },
      { key: 'api-keys', label: 'API Management', icon: Key },
      { key: 'notifications', label: 'Notifications', icon: Bell },
      { key: 'devices', label: 'Devices', icon: MonitorSmartphone },
      { key: 'roles', label: 'Admin Roles', icon: ShieldCheck },
      { key: 'audit-logs', label: 'Log Management', icon: FileText },
      { key: 'settings', label: 'Admin Settings', icon: Settings },
    ],
  },
];

const THEME_STORAGE_KEY = 'vexora_admin_theme';

export function AdminPanelPage({ section = 'dashboard', navigate }: AdminPanelPageProps) {
  const { user, isAdmin, loading, logout } = useAuth();
  const { settings } = useSiteConfig();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [websites, setWebsites] = useState<any[]>([]);
  const [activeSiteId, setActiveSiteIdState] = useState<number | null>(() => getActiveWebsiteId());
  const [siteSwitchNonce, setSiteSwitchNonce] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      navigate('/admin/login');
    }
  }, [loading, user, isAdmin, navigate]);

  const loadWebsites = () => {
    apiFetch('/api/admin/websites')
      .then((d) => {
        const list = d.websites || [];
        setWebsites(list);
        if (list.length > 0) {
          const currentId = getActiveWebsiteId();
          const valid = currentId && list.some((w: any) => w.id === currentId);
          if (!valid) {
            const primary = list.find((w: any) => w.isPrimary) || list[0];
            setActiveWebsiteId(primary.id);
            setActiveSiteIdState(primary.id);
          } else {
            setActiveSiteIdState(currentId);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (user?.id && isAdmin) {
      loadWebsites();
    }
  }, [user?.id, isAdmin]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const el = document.getElementById('admin-quick-search') as HTMLInputElement | null;
        el?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleSelectWebsite = (id: number) => {
    setActiveWebsiteId(id);
    setActiveSiteIdState((prev) => {
      if (prev !== null && prev !== id) {
        setSiteSwitchNonce((n) => n + 1);
      }
      return id;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-8">
        <div className="mx-auto max-w-6xl h-96 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return null;
  }

  const rawSection =
    !section || section === 'overview' || section === 'analytics'
      ? 'dashboard'
      : section === 'log-management'
      ? 'audit-logs'
      : section;
  const legacySiteTab =
    rawSection === 'websites' ? 'websites' : rawSection === 'domains' ? 'domains' : undefined;
  const normalizedSection = rawSection;
  const allItems = ADMIN_GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, group: g.group })));
  const activeMeta =
    legacySiteTab === 'websites'
      ? { key: 'websites', label: 'Connected Websites', group: 'Infrastructure & Settings', icon: Globe }
      : legacySiteTab === 'domains'
      ? { key: 'domains', label: 'Domains & SSL', group: 'Infrastructure & Settings', icon: Globe }
      : allItems.find((i) => i.key === normalizedSection) || allItems[0];
  const activeKey = activeMeta.key;

  const activeSite = websites.find((w) => w.id === activeSiteId) || websites[0];

  const selectSection = (key: string) => {
    setSidebarOpen(false);
    setSearchTerm('');
    setSearchFocused(false);
    navigate(`/admin/${key}`);
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const matchingNavItems = searchTerm.trim()
    ? allItems.filter(
        (it) =>
          it.label.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
          it.group.toLowerCase().includes(searchTerm.trim().toLowerCase())
      )
    : [];

  const isLight = theme === 'light';

  const SidebarNav = () => (
    <nav className="space-y-4">
      {ADMIN_GROUPS.map((grp) => {
        const isCollapsed = Boolean(collapsedGroups[grp.group]);
        return (
          <div key={grp.group}>
            <button
              type="button"
              onClick={() => toggleGroup(grp.group)}
              className={`flex w-full items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                isLight ? 'text-slate-400 hover:text-slate-700' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <span>{grp.group}</span>
              {isCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
            {!isCollapsed && (
              <div className="mt-1 space-y-0.5">
                {grp.items.map((item) => {
                  const active = activeKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectSection(item.key)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        active
                          ? isLight
                            ? 'bg-amber-50 text-amber-700 font-semibold border border-amber-200/80'
                            : 'bg-amber-500/15 text-amber-300 font-semibold'
                          : isLight
                          ? 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
                          : 'text-slate-400 font-medium hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <item.icon className={`h-4 w-4 shrink-0 ${active ? (isLight ? 'text-amber-600' : 'text-amber-400') : ''}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div
      className={`min-h-screen lg:h-screen lg:overflow-hidden flex flex-col ${
        isLight ? 'admin-theme-light bg-[#F8FAFC] text-slate-900' : 'bg-[#090C13] text-slate-100'
      }`}
    >
      {/* Dedicated Top Bar */}
      <header
        className={`sticky top-0 z-40 shrink-0 border-b px-4 sm:px-6 ${
          isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-[#0B0E16]'
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden ${
                isLight ? 'border-slate-200 text-slate-700' : 'border-white/10 text-slate-300'
              }`}
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div
                className={`flex items-center justify-center rounded-lg px-2 py-1 ${
                  isLight ? 'bg-[#0B0E16]' : ''
                }`}
              >
                <img
                  src={settings.logoUrl || '/assets/aistudio/vexora_logo_transparent.png'}
                  alt={settings.platformName || 'VEXORA'}
                  className="h-6 w-auto max-w-[110px] object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <p className={`font-display text-xs font-bold leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Platform Admin
                </p>
                <p className={`text-[10px] font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Multi-OTT Control Center
                </p>
              </div>
            </div>

            {/* Active Website Selector */}
            <div className="ml-2 flex items-center gap-2">
              <div
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-white/15 bg-[#10141E]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeSite?.healthStatus === 'offline'
                      ? 'bg-red-500'
                      : activeSite?.healthStatus === 'degraded'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                />
                <select
                  aria-label="Select OTT Website"
                  value={activeSiteId || ''}
                  onChange={(e) => handleSelectWebsite(Number(e.target.value))}
                  className="bg-transparent text-xs font-semibold outline-none pr-1 cursor-pointer"
                >
                  {websites.length === 0 ? (
                    <option value="">VEXORA Primary OTT</option>
                  ) : (
                    websites.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.connectorType === 'local' ? 'Primary' : w.environment})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="button"
                onClick={() => selectSection('websites')}
                className={`hidden md:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                  isLight
                    ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                    : 'border-white/10 text-slate-300 hover:bg-white/5'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Manage Sites</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Global Search */}
            <div className="relative hidden md:block w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                id="admin-quick-search"
                type="search"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Jump to module... (Ctrl+K)"
                className={`h-9 w-full rounded-lg border pl-8 pr-3 text-xs outline-none ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-900 focus:border-amber-500'
                    : 'border-white/10 bg-[#10141E] text-white focus:border-amber-500'
                }`}
              />
              {searchFocused && matchingNavItems.length > 0 && (
                <div
                  className={`absolute left-0 right-0 top-10 z-50 max-h-64 overflow-y-auto rounded-xl border p-1.5 shadow-xl ${
                    isLight ? 'border-slate-200 bg-white' : 'border-white/15 bg-[#10141E]'
                  }`}
                >
                  {matchingNavItems.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onMouseDown={() => selectSection(m.key)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                        isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-white/10 text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <m.icon className="h-3.5 w-3.5 text-amber-500" />
                        {m.label}
                      </span>
                      <span className="text-[10px] text-slate-400">{m.group}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label="Toggle Light/Dark theme"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  : 'border-white/10 bg-[#10141E] text-amber-300 hover:bg-white/5'
              }`}
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className={`hidden sm:inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium ${
                isLight
                  ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  : 'border-white/10 text-slate-300 hover:bg-white/5'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Site</span>
            </button>

            <div className="flex items-center gap-2 pl-1">
              <div className="hidden lg:block text-right">
                <p className={`text-xs font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {user.fullName}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">{user.role}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/admin/login');
                }}
                title="Sign Out"
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                  isLight
                    ? 'border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                    : 'border-white/15 text-slate-300 hover:bg-red-500/10 hover:text-red-300'
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar (Fixed Position, Independently Scrollable) */}
        <aside
          className={`hidden w-64 shrink-0 border-r p-4 lg:flex lg:flex-col lg:h-full lg:overflow-y-auto ${
            isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-[#0B0E16]'
          }`}
        >
          <SidebarNav />
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
            <aside
              className={`relative z-10 w-68 overflow-y-auto border-r p-4 ${
                isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-[#0B0E16]'
              }`}
            >
              <SidebarNav />
            </aside>
          </div>
        )}

        {/* Active Module Workspace (Scrolls Independently) */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:h-full lg:overflow-y-auto lg:p-8">
          <div
            className={`mb-6 flex flex-col gap-2 border-b pb-4 sm:flex-row sm:items-center sm:justify-between ${
              isLight ? 'border-slate-200' : 'border-white/10'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-slate-400">
                {activeMeta.group} &gt; {activeMeta.label}
              </p>
              <h1 className={`font-display text-2xl font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {activeMeta.label}
              </h1>
            </div>
            {activeSite && (
              <div
                className={`inline-flex items-center gap-2 self-start rounded-lg border px-3 py-1.5 text-xs ${
                  isLight ? 'border-slate-200 bg-white text-slate-700' : 'border-white/10 bg-[#10141E] text-slate-300'
                }`}
              >
                <Globe className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Target Site: <strong className="font-semibold">{activeSite.name}</strong>
                </span>
              </div>
            )}
          </div>

          <div key={`${activeKey}-${siteSwitchNonce}`}>
            {activeKey === 'dashboard' && <AdminOverviewSection onNavigateSection={selectSection} />}
            {activeKey === 'live-tv' && <AdminLiveTvSection />}
            {activeKey === 'live-monitor' && <AdminLiveMonitorDashboard />}
            {activeKey === 'channel-categories' && <AdminChannelCategoriesSection />}
            {activeKey === 'streams' && <AdminStreamManagementSection />}
            {activeKey === 'streaming-config' && <AdminStreamingConfigSection />}
            {activeKey === 'movies' && <AdminContentSection contentType="movie" />}
            {activeKey === 'drama' && <AdminContentSection contentType="drama" />}
            {activeKey === 'series' && <AdminContentSection contentType="series" />}
            {activeKey === 'episodes' && <AdminEpisodesManagerSection />}
            {activeKey === 'sports' && <AdminContentSection contentType="sports" />}
            {activeKey === 'categories' && <AdminCategoriesGenresSection />}
            {activeKey === 'excel-import' && <AdminExcelImportModule />}
            {activeKey === 'pages' && <AdminPageManagement navigate={navigate} />}
            {activeKey === 'navigation' && <AdminNavigationManagement />}
            {activeKey === 'media' && <AdminMediaManagement />}
            {activeKey === 'layout-management' && <AdminLayoutManagement initialTab="homepage" />}
            {activeKey === 'hero-slider' && <AdminHeroSliderSection />}
            {activeKey === 'homepage-layout' && <AdminHomepageLayoutSection />}
            {activeKey === 'advertisements' && <AdminAdvertisementsSection />}
            {activeKey === 'users' && <AdminUsersSection />}
            {activeKey === 'subscriptions' && <AdminSubscriptionsSection />}
            {activeKey === 'packages' && <AdminPackagesSection />}
            {activeKey === 'wallets' && <AdminWalletsSection />}
            {activeKey === 'payments' && <AdminPaymentsAndTransactionsSection mode="payments" />}
            {activeKey === 'transactions' && <AdminPaymentsAndTransactionsSection mode="transactions" />}
            {activeKey === 'monitoring' && <AdminMonitoringSection />}
            {activeKey === 'api-keys' && <AdminApiManagementSection />}
            {activeKey === 'notifications' && <AdminNotificationsSection />}
            {activeKey === 'devices' && <AdminDevicesSection />}
            {activeKey === 'roles' && <AdminRolesSection />}
            {activeKey === 'audit-logs' && <AdminAuditLogsSection onNavigateSection={selectSection} />}
            {activeKey === 'settings' && <AdminSettingsSection />}
            {activeKey === 'websites' && (
              <AdminWebsitesSection
                activeWebsiteId={activeSiteId}
                onSelectWebsite={handleSelectWebsite}
                onWebsitesChanged={loadWebsites}
              />
            )}
            {activeKey === 'domains' && <AdminDomainsSection />}
          </div>
        </main>
      </div>
    </div>
  );
}
