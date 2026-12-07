import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Crown,
  Film,
  Heart,
  History,
  LayoutDashboard,
  LogOut,
  MonitorSmartphone,
  Radio,
  Search,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSiteConfig } from '../context/SiteConfigContext.tsx';
import { apiFetch, formatCurrency } from '../services/api.ts';
import { prefetchChannelsCatalog } from '../services/catalogCache.ts';
import { ContentItem, LiveChannel } from '../types/platform.ts';
import { useMobileDeviceViewport } from '../utils/mobileViewport.ts';

interface NavbarProps {
  currentPath: string;
  navigate: (path: string) => void;
}

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  isRead?: boolean;
  createdAt?: string;
}

const MOBILE_CATEGORY_TABS = [
  { label: 'Home', url: '/' },
  { label: 'Live TV', url: '/live-tv' },
  { label: 'Sports', url: '/sports' },
  { label: 'Drama', url: '/drama' },
  { label: 'Movies', url: '/movies' },
  { label: 'Series', url: '/series' },
];

export function Navbar({ currentPath, navigate }: NavbarProps) {
  const { user, wallet, activeSubscription, logout } = useAuth();
  const { settings, headerNav } = useSiteConfig();
  const { isMobileViewport } = useMobileDeviceViewport();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<{
    channels: LiveChannel[];
    items: ContentItem[];
    total: number;
  }>({ channels: [], items: [], total: 0 });
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [mobileScrolled, setMobileScrolled] = useState(false);
  const mobileSearchWrapRef = useRef<HTMLDivElement>(null);
  const tabletSearchWrapRef = useRef<HTMLDivElement>(null);
  const desktopSearchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setMobileScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [currentPath]);

  useEffect(() => {
    if (!searchOpen) {
      setSuggestions({ channels: [], items: [], total: 0 });
      setSuggestionsLoading(false);
      return;
    }
    const trimmed = searchQuery.trim().replace(/\s+/g, ' ');
    if (!trimmed) {
      setSuggestions({ channels: [], items: [], total: 0 });
      setSuggestionsLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setSuggestionsLoading(true);
    const timer = window.setTimeout(() => {
      apiFetch(`/api/search?q=${encodeURIComponent(trimmed)}&page=1&limit=12`, {
        signal: controller.signal,
      })
        .then((data) => {
          if (cancelled) return;
          const nextChannels: LiveChannel[] = Array.isArray(data?.channels) ? data.channels : [];
          const nextItems: ContentItem[] = [
            ...(Array.isArray(data?.movies) ? data.movies : []),
            ...(Array.isArray(data?.drama) ? data.drama : []),
            ...(Array.isArray(data?.series) ? data.series : []),
            ...(Array.isArray(data?.sports) ? data.sports : []),
          ];
          setSuggestions({
            channels: nextChannels,
            items: nextItems,
            total: typeof data?.total === 'number' ? data.total : nextChannels.length + nextItems.length,
          });
        })
        .catch(() => {
          if (!cancelled) {
            setSuggestions({ channels: [], items: [], total: 0 });
          }
        })
        .finally(() => {
          if (!cancelled) setSuggestionsLoading(false);
        });
    }, 150);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const inMobile = mobileSearchWrapRef.current?.contains(target);
      const inTablet = tabletSearchWrapRef.current?.contains(target);
      const inDesktop = desktopSearchWrapRef.current?.contains(target);
      if (!inMobile && !inTablet && !inDesktop) {
        setSearchOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!accountOpen && !notifOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setAccountOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accountOpen, notifOpen]);

  const isAdminRoute = currentPath === '/admin' || currentPath.startsWith('/admin/');

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    let cancelled = false;
    apiFetch('/api/user/notifications')
      .then((res) => {
        if (!cancelled) {
          setNotifications(Array.isArray(res?.notifications) ? res.notifications : []);
        }
      })
      .catch(() => {
        if (!cancelled) setNotifications([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markNotificationRead = async (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    try {
      await apiFetch(`/api/user/notifications/${id}/read`, { method: 'POST' });
    } catch {
      // ignore background error
    }
  };

  const handleNavTarget = (url: string, openInNewTab?: boolean) => {
    if (openInNewTab || /^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(url);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`);
      setSearchOpen(false);
    } else {
      navigate('/search');
      setSearchOpen(false);
    }
  };

  if (isAdminRoute) {
    return null;
  }

  const showCategoryStrip =
    currentPath === '/' ||
    currentPath === '/live-tv' ||
    currentPath === '/movies' ||
    currentPath === '/series' ||
    currentPath === '/sports' ||
    currentPath === '/drama';

  const isOverlayHeroPage = showCategoryStrip;

  const handleSelectChannelSuggestion = (ch: LiveChannel) => {
    setSearchOpen(false);
    navigate(`/live-tv?channel=${encodeURIComponent(ch.slug)}`);
  };

  const handleSelectContentSuggestion = (item: ContentItem) => {
    setSearchOpen(false);
    navigate(isMobileViewport ? `/title/${item.slug}?autoplay=1` : `/title/${item.slug}`);
  };

  const handleSearchKeyNav = (
    e: React.KeyboardEvent,
    containerEl: HTMLElement | null
  ) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (!containerEl) return;
    const focusables = Array.from(
      containerEl.querySelectorAll<HTMLElement>('input[inputmode="search"], [data-search-suggestion]')
    );
    if (focusables.length <= 1) return;
    const idx = focusables.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = idx < 0 || idx >= focusables.length - 1 ? 0 : idx + 1;
      focusables[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = idx <= 0 ? focusables.length - 1 : idx - 1;
      focusables[prev]?.focus();
    }
  };

  const renderSearchSuggestions = (variant: 'mobile' | 'tablet' | 'desktop') => {
    const trimmed = searchQuery.trim();
    if (!searchOpen || !trimmed) return null;
    const { channels, items, total } = suggestions;
    const hasResults = channels.length > 0 || items.length > 0;

    return (
      <div
        role="listbox"
        aria-label="Search suggestions"
        className={
          variant === 'desktop'
            ? 'absolute right-0 top-full z-[60] mt-2.5 max-h-[70vh] w-[360px] overflow-y-auto rounded-2xl border border-white/15 bg-[#10121C]/98 p-2 shadow-2xl backdrop-blur-xl'
            : variant === 'tablet'
              ? 'mt-2 max-h-[60vh] w-full overflow-y-auto rounded-xl border border-white/15 bg-[#10121C]/98 p-2 shadow-2xl backdrop-blur-xl'
              : 'mt-2 max-h-[60vh] w-full overflow-y-auto rounded-xl border border-white/15 bg-[#10121C]/98 p-2 shadow-2xl backdrop-blur-xl'
        }
      >
        {suggestionsLoading && !hasResults ? (
          <div className="px-3 py-4 text-center text-xs text-slate-400">
            Searching "{trimmed}"...
          </div>
        ) : !hasResults ? (
          <div className="px-3 py-4 text-center text-xs text-slate-400">
            No matching channels or titles for "{trimmed}".
          </div>
        ) : (
          <div className="space-y-1">
            {channels.slice(0, 8).map((ch) => (
              <button
                key={`ch-${ch.id}`}
                type="button"
                data-search-suggestion
                onClick={() => handleSelectChannelSuggestion(ch)}
                className="tv-focusable flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/10"
              >
                <div className="flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-white p-0.5">
                  <img
                    src={ch.logoUrl}
                    alt={ch.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-semibold text-white">{ch.name}</p>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-red-600/90 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      <Radio className="h-2.5 w-2.5" />
                      <span>LIVE</span>
                    </span>
                  </div>
                  <p className="truncate font-mono-num text-[11px] text-slate-400">
                    CH {ch.channelNumber} · {ch.language}
                  </p>
                </div>
              </button>
            ))}

            {items.slice(0, 8).map((item) => {
              const typeLabel =
                item.contentType === 'series'
                  ? 'Web Series'
                  : item.contentType.charAt(0).toUpperCase() + item.contentType.slice(1);
              return (
                <button
                  key={`vod-${item.id}`}
                  type="button"
                  data-search-suggestion
                  onClick={() => handleSelectContentSuggestion(item)}
                  className="tv-focusable flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/10"
                >
                  <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-[#181B26]">
                    {item.backdropUrl || item.posterUrl ? (
                      <img
                        src={item.backdropUrl || item.posterUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Film className="h-4 w-4 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">{item.title}</p>
                    <p className="truncate text-[11px] text-slate-400">
                      {typeLabel} · {item.releaseYear} · {item.language}
                    </p>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              data-search-suggestion
              onClick={() => {
                setSearchOpen(false);
                navigate(`/search?q=${encodeURIComponent(trimmed)}`);
              }}
              className="tv-focusable mt-1 flex w-full items-center justify-center rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-semibold text-pink-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              See all {total} results for "{trimmed}"
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile-Only (< 768px) Top App Header + Screen-Fit Category Tabs */}
      {(() => {
        const hideTopBarOnScroll =
          showCategoryStrip && mobileScrolled && !searchOpen && !notifOpen && !accountOpen;
        return (
          <div
            ref={mobileSearchWrapRef}
            onKeyDown={(e) => handleSearchKeyNav(e, mobileSearchWrapRef.current)}
            className={`md:hidden ${
              isOverlayHeroPage ? 'fixed top-0 inset-x-0 z-40' : 'sticky top-0 z-40'
            }`}
          >
            <div
              className={`transition-all duration-200 ${
                hideTopBarOnScroll
                  ? 'bg-transparent'
                  : isOverlayHeroPage && !mobileScrolled && !searchOpen
                    ? 'bg-gradient-to-b from-black/65 via-black/30 to-transparent'
                    : 'border-b border-white/[0.08] bg-[#06050B]/95 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
              }`}
            >
              <header
                aria-hidden={hideTopBarOnScroll || undefined}
                className={`px-3 transition-all duration-200 ${
                  hideTopBarOnScroll
                    ? 'max-h-0 overflow-hidden opacity-0 -translate-y-3 pointer-events-none'
                    : 'max-h-48 opacity-100 translate-y-0'
                }`}
              >
                <div className="flex h-12 items-center justify-between gap-2">
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/');
                    }}
                    aria-label={settings.platformName || 'VEXORA'}
                    className="flex items-center whitespace-nowrap shrink-0 py-1"
                  >
                    <img
                      src={settings.logoUrl || '/assets/aistudio/vexora_logo_transparent.png'}
                      alt={settings.platformName || 'VEXORA'}
                      className="h-6 w-auto max-w-[118px] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
                    />
                  </a>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={searchOpen ? 'Close search bar' : 'Search catalog'}
                      onClick={() => {
                        setNotifOpen(false);
                        setAccountOpen(false);
                        setSearchOpen((prev) => !prev);
                      }}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 transition-all"
                    >
                      {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Notifications"
                        onClick={() => {
                          setSearchOpen(false);
                          setAccountOpen(false);
                          setNotifOpen((prev) => !prev);
                        }}
                        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 transition-all"
                      >
                        <Bell className="h-5 w-5" />
                        {unreadCount > 0 && (
                          <span
                            aria-label={`${unreadCount} unread notifications`}
                            className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-[#06050B]"
                          />
                        )}
                      </button>

                      {notifOpen && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                          <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-white/15 bg-[#120F1F] p-3 shadow-2xl">
                            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                              <span className="text-xs font-bold text-white">Notifications</span>
                              {user && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNotifOpen(false);
                                    navigate('/dashboard');
                                  }}
                                  className="text-[11px] font-semibold text-purple-300 hover:text-white"
                                >
                                  View Dashboard
                                </button>
                              )}
                            </div>

                            {!user ? (
                              <div className="space-y-2.5 py-2 text-xs text-slate-300">
                                <p>Sign in to receive account alerts, trial reminders, and channel updates.</p>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNotifOpen(false);
                                      navigate('/login');
                                    }}
                                    className="flex-1 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] py-2 text-xs font-semibold text-white"
                                  >
                                    Sign In
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNotifOpen(false);
                                      navigate('/plans');
                                    }}
                                    className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-200"
                                  >
                                    Plans
                                  </button>
                                </div>
                              </div>
                            ) : notifications.length === 0 ? (
                              <p className="py-4 text-center text-xs text-slate-400">
                                You are all caught up.
                              </p>
                            ) : (
                              <div className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
                                {notifications.slice(0, 6).map((n) => (
                                  <div
                                    key={n.id}
                                    className={`rounded-xl border p-2.5 ${
                                      n.isRead
                                        ? 'border-white/5 bg-white/[0.02] opacity-75'
                                        : 'border-purple-500/30 bg-purple-500/10'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-xs font-semibold text-white">{n.title}</p>
                                      {!n.isRead && (
                                        <button
                                          type="button"
                                          aria-label="Mark notification read"
                                          onClick={() => markNotificationRead(n.id)}
                                          className="rounded-md bg-white/10 p-1 text-purple-300 hover:text-white"
                                        >
                                          <Check className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                                      {n.message}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label={user ? 'Account menu' : 'Sign in'}
                        onClick={() => {
                          setSearchOpen(false);
                          setNotifOpen(false);
                          if (!user) {
                            navigate('/login');
                          } else {
                            setAccountOpen((prev) => !prev);
                          }
                        }}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full active:scale-95 transition-transform"
                      >
                        {user ? (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-xs font-bold text-white ring-2 ring-white/40">
                            {user.fullName?.[0]?.toUpperCase() || 'U'}
                          </span>
                        ) : (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-black/35 text-white">
                            <UserIcon className="h-4 w-4" />
                          </span>
                        )}
                      </button>

                      {accountOpen && user && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                          <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-white/15 bg-[#120F1F] p-2 shadow-2xl">
                            <div className="border-b border-white/10 px-3 py-2.5">
                              <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
                              <p className="truncate text-xs text-slate-400">{user.email || user.phone}</p>
                              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-300 font-mono-num">
                                <span>{activeSubscription ? activeSubscription.package.name : 'No Plan'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-purple-300">
                                  {wallet ? formatCurrency(wallet.balanceCents) : '$0.00'}
                                </span>
                              </div>
                            </div>
                            <div className="py-1 text-sm">
                              <DropdownItem
                                icon={<LayoutDashboard className="h-4 w-4" />}
                                label="Dashboard"
                                onClick={() => {
                                  setAccountOpen(false);
                                  navigate('/dashboard');
                                }}
                              />
                              <DropdownItem
                                icon={<CreditCard className="h-4 w-4" />}
                                label="Subscription Plans"
                                onClick={() => {
                                  setAccountOpen(false);
                                  navigate('/plans');
                                }}
                              />
                              <DropdownItem
                                icon={<History className="h-4 w-4" />}
                                label="Watch History"
                                onClick={() => {
                                  setAccountOpen(false);
                                  navigate('/history');
                                }}
                              />
                              <DropdownItem
                                icon={<Heart className="h-4 w-4" />}
                                label="Favorites"
                                onClick={() => {
                                  setAccountOpen(false);
                                  navigate('/favorites');
                                }}
                              />
                              <DropdownItem
                                icon={<MonitorSmartphone className="h-4 w-4" />}
                                label="Devices"
                                onClick={() => {
                                  setAccountOpen(false);
                                  navigate('/devices');
                                }}
                              />
                              <DropdownItem
                                icon={<Settings className="h-4 w-4" />}
                                label="Profile Settings"
                                onClick={() => {
                                  setAccountOpen(false);
                                  navigate('/profile');
                                }}
                              />
                            </div>
                            <div className="border-t border-white/10 pt-1">
                              <DropdownItem
                                icon={<LogOut className="h-4 w-4" />}
                                label="Sign Out"
                                onClick={async () => {
                                  setAccountOpen(false);
                                  await logout();
                                  navigate('/');
                                }}
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {searchOpen && (
                  <form onSubmit={handleSearchSubmit} className="pb-2.5 pt-1">
                    <div className="relative flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          inputMode="search"
                          aria-label="Search channels, movies, drama"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search channels, movies, drama..."
                          autoFocus
                          className="h-9 w-full rounded-lg border border-white/20 bg-[#120F1F]/95 pl-10 pr-4 text-xs text-white placeholder-slate-400 focus:border-red-500 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="h-9 shrink-0 rounded-lg bg-[#E50914] px-4 text-xs font-semibold text-white"
                      >
                        Go
                      </button>
                    </div>
                    {renderSearchSuggestions('mobile')}
                  </form>
                )}
              </header>

              {showCategoryStrip && (
                <nav
                  aria-label="Mobile categories"
                  className={`flex w-full items-center justify-between px-3 transition-all duration-200 ${
                    hideTopBarOnScroll ? 'gap-1.5 py-2' : 'gap-1 pb-2 pt-0.5'
                  }`}
                >
                  {MOBILE_CATEGORY_TABS.map((tab) => {
                    const active =
                      tab.url === '/'
                        ? currentPath === '/'
                        : currentPath === tab.url || currentPath.startsWith(tab.url);
                    return (
                      <button
                        key={tab.url}
                        type="button"
                        onMouseEnter={() => {
                          if (tab.url === '/live-tv') prefetchChannelsCatalog(false);
                          else if (tab.url === '/sports') prefetchChannelsCatalog(true);
                        }}
                        onFocus={() => {
                          if (tab.url === '/live-tv') prefetchChannelsCatalog(false);
                          else if (tab.url === '/sports') prefetchChannelsCatalog(true);
                        }}
                        onClick={() => navigate(tab.url)}
                        aria-current={active ? 'page' : undefined}
                        className={
                          hideTopBarOnScroll
                            ? `flex-1 min-w-0 h-8 rounded-full border px-1 text-[11px] tracking-tight whitespace-nowrap text-center backdrop-blur-md transition-all active:scale-95 ${
                                active
                                  ? 'border-white/30 bg-[#E50914]/90 font-bold text-white shadow-[0_4px_14px_rgba(229,9,20,0.45)]'
                                  : 'border-white/20 bg-black/45 font-semibold text-white/95 shadow-[0_4px_12px_rgba(0,0,0,0.35)] hover:bg-black/60'
                              }`
                            : `relative flex-1 min-w-0 bg-transparent border-0 px-0.5 py-1.5 text-[11px] tracking-tight whitespace-nowrap text-center transition-colors active:opacity-75 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                                active
                                  ? 'font-bold text-white'
                                  : 'font-medium text-white/85 hover:text-white'
                              }`
                        }
                      >
                        {hideTopBarOnScroll ? (
                          tab.label
                        ) : (
                          <span className="inline-flex flex-col items-center">
                            <span>{tab.label}</span>
                            {active && (
                              <span className="mt-0.5 block h-[2px] w-5 rounded-full bg-white shadow-[0_1px_6px_rgba(255,255,255,0.75)]" />
                            )}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>
          </div>
        );
      })()}

      {/* Tablet-Only (768px - 1279px) Adaptive Overlay & Scroll Button-Overlay Header */}
      {(() => {
        const tabletScrolledOverlay =
          showCategoryStrip && mobileScrolled && !searchOpen && !notifOpen && !accountOpen;
        return (
          <div
            ref={tabletSearchWrapRef}
            onKeyDown={(e) => handleSearchKeyNav(e, tabletSearchWrapRef.current)}
            className={`hidden md:block xl:hidden ${
              isOverlayHeroPage
                ? tabletScrolledOverlay
                  ? 'fixed top-2.5 inset-x-0 z-50 px-4 lg:px-6 pointer-events-none'
                  : 'fixed top-0 inset-x-0 z-50 px-4 lg:px-6 pt-2.5 pointer-events-none'
                : 'sticky top-0 z-50 border-b border-white/[0.06] bg-[#06050B]/92 px-4 lg:px-6 py-2.5 backdrop-blur-xl'
            }`}
          >
            <div className="mx-auto max-w-[1040px]">
              <header
                className={`pointer-events-auto flex items-center transition-all duration-200 ${
                  tabletScrolledOverlay
                    ? 'h-12 justify-center border-0 bg-transparent px-0 shadow-none'
                    : isOverlayHeroPage
                      ? searchOpen
                        ? 'h-14 justify-between gap-3 rounded-2xl border border-white/15 bg-[#090812]/92 px-4 backdrop-blur-xl shadow-[0_14px_38px_rgba(0,0,0,0.65)]'
                        : 'h-14 justify-between gap-3 border-0 bg-gradient-to-b from-black/65 via-black/30 to-transparent px-2'
                      : 'h-14 justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4'
                }`}
              >
                {!tabletScrolledOverlay && (
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/');
                    }}
                    aria-label={settings.platformName || 'VEXORA'}
                    className="flex items-center whitespace-nowrap shrink-0 py-1"
                  >
                    <img
                      src={settings.logoUrl || '/assets/aistudio/vexora_logo_transparent.png'}
                      alt={settings.platformName || 'VEXORA'}
                      className="h-7 w-auto max-w-[126px] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
                    />
                  </a>
                )}

                <nav
                  aria-label="Tablet categories"
                  className={
                    tabletScrolledOverlay
                      ? 'flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 p-1 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
                      : isOverlayHeroPage && !searchOpen
                        ? 'flex items-center gap-1 lg:gap-2 bg-transparent p-0'
                        : 'flex items-center gap-0.5 lg:gap-1 rounded-xl border border-white/10 bg-black/35 p-1'
                  }
                >
                  {MOBILE_CATEGORY_TABS.map((tab) => {
                    const active =
                      tab.url === '/'
                        ? currentPath === '/'
                        : currentPath === tab.url || currentPath.startsWith(tab.url);
                    return (
                      <button
                        key={`tab-${tab.url}`}
                        type="button"
                        onMouseEnter={() => {
                          if (tab.url === '/live-tv') prefetchChannelsCatalog(false);
                          else if (tab.url === '/sports') prefetchChannelsCatalog(true);
                        }}
                        onFocus={() => {
                          if (tab.url === '/live-tv') prefetchChannelsCatalog(false);
                          else if (tab.url === '/sports') prefetchChannelsCatalog(true);
                        }}
                        onClick={() => navigate(tab.url)}
                        aria-current={active ? 'page' : undefined}
                        className={
                          tabletScrolledOverlay
                            ? `rounded-full border px-3.5 lg:px-4 py-1.5 text-xs whitespace-nowrap shrink-0 backdrop-blur-md transition-all active:scale-95 ${
                                active
                                  ? 'border-white/30 bg-[#E50914]/90 font-semibold text-white shadow-[0_4px_14px_rgba(229,9,20,0.45)]'
                                  : 'border-white/15 bg-black/40 font-medium text-white/95 hover:bg-black/60 hover:text-white'
                              }`
                            : isOverlayHeroPage && !searchOpen
                              ? `relative bg-transparent border-0 px-2.5 lg:px-3 py-1.5 text-xs whitespace-nowrap shrink-0 transition-colors active:opacity-75 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                                  active
                                    ? 'font-bold text-white'
                                    : 'font-medium text-white/85 hover:text-white'
                                }`
                              : `rounded-lg px-2.5 lg:px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                                  active
                                    ? 'bg-[#E50914] font-semibold text-white shadow-[0_4px_14px_rgba(229,9,20,0.45)]'
                                    : 'font-medium text-slate-200/85 hover:bg-white/10 hover:text-white'
                                }`
                        }
                      >
                        {isOverlayHeroPage && !searchOpen && !tabletScrolledOverlay ? (
                          <span className="inline-flex flex-col items-center">
                            <span>{tab.label}</span>
                            {active && (
                              <span className="mt-0.5 block h-[2px] w-5 rounded-full bg-white shadow-[0_1px_6px_rgba(255,255,255,0.75)]" />
                            )}
                          </span>
                        ) : (
                          tab.label
                        )}
                      </button>
                    );
                  })}
                </nav>

                {!tabletScrolledOverlay && (
                  <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label={searchOpen ? 'Close search bar' : 'Search catalog'}
                onClick={() => {
                  setNotifOpen(false);
                  setAccountOpen(false);
                  setSearchOpen((prev) => !prev);
                }}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                  searchOpen
                    ? 'border-red-500/50 bg-[#E50914]/20 text-white'
                    : 'border-white/10 bg-white/[0.05] text-slate-100 hover:bg-white/12'
                }`}
              >
                {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => {
                    setSearchOpen(false);
                    setAccountOpen(false);
                    setNotifOpen((prev) => !prev);
                  }}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-100 hover:bg-white/12 active:scale-95 transition-all"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span
                      aria-label={`${unreadCount} unread notifications`}
                      className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-[#090812]"
                    />
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                    <div className="absolute right-0 z-50 mt-2.5 w-80 rounded-2xl border border-white/15 bg-[#120F1F]/98 p-3 shadow-2xl backdrop-blur-xl">
                      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="text-xs font-bold text-white">Notifications</span>
                        {user && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate('/dashboard');
                            }}
                            className="text-[11px] font-semibold text-purple-300 hover:text-white"
                          >
                            View Dashboard
                          </button>
                        )}
                      </div>

                      {!user ? (
                        <div className="space-y-2.5 py-2 text-xs text-slate-300">
                          <p>Sign in to receive account alerts, trial reminders, and channel updates.</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                navigate('/login');
                              }}
                              className="flex-1 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] py-2 text-xs font-semibold text-white"
                            >
                              Sign In
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                navigate('/plans');
                              }}
                              className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-200"
                            >
                              Plans
                            </button>
                          </div>
                        </div>
                      ) : notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-400">
                          You are all caught up.
                        </p>
                      ) : (
                        <div className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
                          {notifications.slice(0, 6).map((n) => (
                            <div
                              key={n.id}
                              className={`rounded-xl border p-2.5 ${
                                n.isRead
                                  ? 'border-white/5 bg-white/[0.02] opacity-75'
                                  : 'border-purple-500/30 bg-purple-500/10'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-semibold text-white">{n.title}</p>
                                {!n.isRead && (
                                  <button
                                    type="button"
                                    aria-label="Mark notification read"
                                    onClick={() => markNotificationRead(n.id)}
                                    className="rounded-md bg-white/10 p-1 text-purple-300 hover:text-white"
                                  >
                                    <Check className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                                {n.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {!user ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setNotifOpen(false);
                    navigate('/login');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white hover:text-black active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  <UserIcon className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </button>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Account menu"
                    onClick={() => {
                      setSearchOpen(false);
                      setNotifOpen(false);
                      setAccountOpen((prev) => !prev);
                    }}
                    className="flex h-9 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-2 text-xs font-medium text-white hover:bg-white/12 active:scale-95 transition-all whitespace-nowrap shrink-0"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-[11px] font-bold text-white">
                      {user.fullName?.[0]?.toUpperCase() || 'U'}
                    </span>
                    <span className="hidden lg:inline max-w-[84px] truncate">{user.fullName}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
                  </button>

                  {accountOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                      <div className="absolute right-0 z-50 mt-2.5 w-64 rounded-2xl border border-white/15 bg-[#120F1F]/98 p-2 shadow-2xl backdrop-blur-xl">
                        <div className="border-b border-white/10 px-3 py-2.5">
                          <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
                          <p className="truncate text-xs text-slate-400">{user.email || user.phone}</p>
                          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-300 font-mono-num">
                            <span>{activeSubscription ? activeSubscription.package.name : 'No Plan'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-purple-300">
                              {wallet ? formatCurrency(wallet.balanceCents) : '$0.00'}
                            </span>
                          </div>
                        </div>
                        <div className="py-1 text-sm">
                          <DropdownItem
                            icon={<LayoutDashboard className="h-4 w-4" />}
                            label="Dashboard"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate('/dashboard');
                            }}
                          />
                          <DropdownItem
                            icon={<CreditCard className="h-4 w-4" />}
                            label="Subscription Plans"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate('/plans');
                            }}
                          />
                          <DropdownItem
                            icon={<History className="h-4 w-4" />}
                            label="Watch History"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate('/history');
                            }}
                          />
                          <DropdownItem
                            icon={<Heart className="h-4 w-4" />}
                            label="Favorites"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate('/favorites');
                            }}
                          />
                          <DropdownItem
                            icon={<MonitorSmartphone className="h-4 w-4" />}
                            label="Devices"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate('/devices');
                            }}
                          />
                          <DropdownItem
                            icon={<Settings className="h-4 w-4" />}
                            label="Profile Settings"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate('/profile');
                            }}
                          />
                        </div>
                        <div className="border-t border-white/10 pt-1">
                          <DropdownItem
                            icon={<LogOut className="h-4 w-4" />}
                            label="Sign Out"
                            onClick={async () => {
                              setAccountOpen(false);
                              await logout();
                              navigate('/');
                            }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
                )}
          </header>

          {searchOpen && (
            <div className="pointer-events-auto mt-2 flex justify-end">
              <form
                onSubmit={handleSearchSubmit}
                className="w-full max-w-[460px] rounded-2xl border border-white/15 bg-[#0C0B16]/96 p-2.5 shadow-2xl backdrop-blur-xl"
              >
                <div className="relative flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      inputMode="search"
                      aria-label="Search channels, movies, drama"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search channels, movies, drama..."
                      autoFocus
                      className="h-10 w-full rounded-xl border border-white/20 bg-[#141124] pl-10 pr-4 text-xs text-white placeholder-slate-400 focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 shrink-0 rounded-xl bg-[#E50914] px-4 text-xs font-semibold text-white hover:brightness-110 transition-all"
                  >
                    Go
                  </button>
                </div>
                {renderSearchSuggestions('tablet')}
              </form>
            </div>
          )}
        </div>
      </div>
        );
      })()}

      {/* Desktop & Smart TV Floating Pill Header */}
      <header className="hidden xl:block fixed top-3.5 inset-x-0 z-50 px-6 pointer-events-none">
        <div className="pointer-events-auto mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-3 rounded-full border border-white/15 bg-black/55 px-6 backdrop-blur-xl shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="flex items-center whitespace-nowrap shrink-0"
              aria-label={settings.platformName || 'VEXORA'}
            >
              <img
                src={settings.logoUrl || '/assets/aistudio/vexora_logo_transparent.png'}
                alt={settings.platformName || 'VEXORA'}
                className="h-8 w-auto max-w-[140px] object-contain"
              />
            </a>
          </div>

          <nav className="flex items-center gap-4 lg:gap-5 text-sm font-medium">
            {headerNav.map((link) => {
              const active =
                link.url === '/'
                  ? currentPath === '/'
                  : currentPath === link.url || currentPath.startsWith(link.url);
              return (
                <a
                  key={link.id}
                  href={link.url}
                  onMouseEnter={() => {
                    if (link.url === '/live-tv') prefetchChannelsCatalog(false);
                    else if (link.url === '/sports') prefetchChannelsCatalog(true);
                  }}
                  onFocus={() => {
                    if (link.url === '/live-tv') prefetchChannelsCatalog(false);
                    else if (link.url === '/sports') prefetchChannelsCatalog(true);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavTarget(link.url, link.openInNewTab);
                  }}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                    active ? 'text-white font-semibold' : 'text-slate-200/85 hover:text-white'
                  }`}
                >
                  <span>{link.label}</span>
                  {link.badgeText && (
                    <span className="rounded bg-pink-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-pink-300">
                      {link.badgeText}
                    </span>
                  )}
                  {active && <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-white" />}
                </a>
              );
            })}

            <button
              type="button"
              onClick={() => navigate('/plans')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] px-4 text-sm font-semibold text-white shadow-md shadow-pink-500/20 hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              <Crown className="h-3.5 w-3.5 fill-current" />
              <span>Subscribe</span>
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              ref={desktopSearchWrapRef}
              onKeyDown={(e) => handleSearchKeyNav(e, desktopSearchWrapRef.current)}
              className="relative"
            >
              {searchOpen ? (
                <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                  <input
                    type="text"
                    inputMode="search"
                    aria-label="Search channels, movies, drama"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search channels, movies, drama..."
                    autoFocus
                    className="h-9 w-64 rounded-full border border-white/20 bg-black/80 pl-3.5 pr-8 text-xs text-white placeholder-slate-400 focus:border-pink-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={() => setSearchOpen(false)}
                    className="absolute right-2.5 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  aria-label="Search catalog"
                  onClick={() => setSearchOpen(true)}
                  className="tv-focusable inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:bg-white/10 transition-colors"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
              {renderSearchSuggestions('desktop')}
            </div>

            {!user ? (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="h-8 rounded-full border border-white/45 px-4 text-sm font-medium text-white hover:bg-white hover:text-black transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen(!accountOpen)}
                  className="flex h-8 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-2.5 text-xs font-medium text-white hover:border-white/50 transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-[11px] font-bold text-white">
                    {user.fullName?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[96px] truncate">{user.fullName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
                </button>

                {accountOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                    <div
                      role="dialog"
                      aria-label="Account menu"
                      data-tv-trap="true"
                      className="absolute right-0 z-50 mt-3 w-64 rounded-2xl border border-white/15 bg-[#12141C] p-2 shadow-2xl"
                    >
                      <div className="border-b border-white/10 px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
                        <p className="truncate text-xs text-slate-400">{user.email || user.phone}</p>
                        <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-300 font-mono-num">
                          <span>{activeSubscription ? activeSubscription.package.name : 'No Plan'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-pink-400">
                            {wallet ? formatCurrency(wallet.balanceCents) : '$0.00'}
                          </span>
                        </div>
                      </div>

                      <div className="py-1 text-sm">
                        <DropdownItem
                          icon={<LayoutDashboard className="h-4 w-4" />}
                          label="Dashboard"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate('/dashboard');
                          }}
                        />
                        <DropdownItem
                          icon={<CreditCard className="h-4 w-4" />}
                          label="Subscription Plans"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate('/plans');
                          }}
                        />
                        <DropdownItem
                          icon={<History className="h-4 w-4" />}
                          label="Watch History"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate('/history');
                          }}
                        />
                        <DropdownItem
                          icon={<Heart className="h-4 w-4" />}
                          label="Favorites"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate('/favorites');
                          }}
                        />
                        <DropdownItem
                          icon={<MonitorSmartphone className="h-4 w-4" />}
                          label="Devices"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate('/devices');
                          }}
                        />
                        <DropdownItem
                          icon={<Settings className="h-4 w-4" />}
                          label="Profile Settings"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate('/profile');
                          }}
                        />
                      </div>

                      <div className="border-t border-white/10 pt-1">
                        <DropdownItem
                          icon={<LogOut className="h-4 w-4" />}
                          label="Sign Out"
                          onClick={async () => {
                            setAccountOpen(false);
                            await logout();
                            navigate('/');
                          }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

function DropdownItem({
  icon,
  label,
  onClick,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
        highlight
          ? 'text-pink-300 hover:bg-pink-500/10 font-semibold'
          : 'text-slate-300 hover:bg-white/5 hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
