import React, { useState } from 'react';
import {
  Bookmark,
  Clapperboard,
  Crown,
  Film,
  Home,
  LayoutGrid,
  PlaySquare,
  Search,
  Trophy,
  Tv,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface MobileBottomNavProps {
  currentPath: string;
  navigate: (path: string) => void;
}

export function MobileBottomNav({ currentPath, navigate }: MobileBottomNavProps) {
  const { user } = useAuth();
  const [browseOpen, setBrowseOpen] = useState(false);

  const isAdminRoute = currentPath === '/admin' || currentPath.startsWith('/admin/');
  if (isAdminRoute) {
    return null;
  }

  const isHomeActive = currentPath === '/';
  const isLiveActive = currentPath === '/live-tv';
  const isBrowseActive =
    browseOpen ||
    currentPath === '/movies' ||
    currentPath === '/series' ||
    currentPath === '/drama' ||
    currentPath === '/sports' ||
    currentPath === '/search';
  const isLibraryActive = currentPath === '/favorites' || currentPath === '/history';
  const isAccountActive =
    currentPath === '/dashboard' ||
    currentPath === '/profile' ||
    currentPath === '/devices' ||
    currentPath === '/plans' ||
    currentPath === '/login' ||
    currentPath === '/register' ||
    currentPath.startsWith('/checkout/');

  const browseOptions = [
    {
      label: 'Live TV',
      subtitle: 'News, sports & 500+ channels',
      path: '/live-tv',
      icon: Tv,
      accent: 'from-purple-600/30 to-fuchsia-600/20 text-purple-300',
    },
    {
      label: 'Movies',
      subtitle: '4K & HD feature films',
      path: '/movies',
      icon: Film,
      accent: 'from-violet-600/30 to-indigo-600/20 text-violet-300',
    },
    {
      label: 'Web Series',
      subtitle: 'Multi-season originals',
      path: '/series',
      icon: PlaySquare,
      accent: 'from-pink-600/30 to-purple-600/20 text-pink-300',
    },
    {
      label: 'Bangla Drama',
      subtitle: 'Natok & Telefilms',
      path: '/drama',
      icon: Clapperboard,
      accent: 'from-fuchsia-600/30 to-rose-600/20 text-fuchsia-300',
    },
    {
      label: 'Sports',
      subtitle: 'Live matches & sports TV',
      path: '/sports',
      icon: Trophy,
      accent: 'from-amber-500/25 to-orange-600/20 text-amber-300',
    },
    {
      label: 'Search All',
      subtitle: 'Find channels or titles',
      path: '/search',
      icon: Search,
      accent: 'from-sky-500/25 to-cyan-600/20 text-sky-300',
    },
  ];

  const handleGo = (path: string) => {
    setBrowseOpen(false);
    navigate(path);
  };

  return (
    <>
      {browseOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setBrowseOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Browse categories"
            className="absolute inset-x-0 bottom-16 rounded-t-3xl border-t border-white/15 bg-[#100D1B]/98 px-4 pt-2 pb-5 shadow-[0_-16px_48px_rgba(0,0,0,0.75)] backdrop-blur-xl"
          >
            <div className="mx-auto my-2 h-1 w-10 rounded-full bg-white/25" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">Browse Catalog</h2>
              <button
                type="button"
                aria-label="Close browse sheet"
                onClick={() => setBrowseOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {browseOptions.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleGo(item.path)}
                    className={`flex min-h-[56px] items-center gap-3 rounded-2xl border p-3 text-left transition-all active:scale-[0.98] ${
                      active
                        ? 'border-purple-500/60 bg-purple-600/20'
                        : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{item.label}</p>
                      <p className="truncate text-[10px] text-slate-400">{item.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleGo('/plans')}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#EC4899] text-xs font-bold text-white shadow-lg shadow-purple-500/25 active:scale-[0.99]"
            >
              <Crown className="h-4 w-4 fill-current" />
              <span>View Membership Plans</span>
            </button>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#0B0914]/95 backdrop-blur-xl pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          <BottomTab
            label="Home"
            icon={<Home className="h-5 w-5" />}
            active={isHomeActive && !browseOpen}
            onClick={() => handleGo('/')}
          />
          <BottomTab
            label="Live TV"
            icon={<Tv className="h-5 w-5" />}
            active={isLiveActive && !browseOpen}
            onClick={() => handleGo('/live-tv')}
          />
          <BottomTab
            label="Browse"
            icon={<LayoutGrid className="h-5 w-5" />}
            active={isBrowseActive}
            onClick={() => setBrowseOpen((prev) => !prev)}
          />
          <BottomTab
            label="Library"
            icon={<Bookmark className="h-5 w-5" />}
            active={isLibraryActive && !browseOpen}
            onClick={() => handleGo('/favorites')}
          />
          <BottomTab
            label="Account"
            icon={<User className="h-5 w-5" />}
            active={isAccountActive && !browseOpen}
            onClick={() => handleGo(user ? '/dashboard' : '/login')}
          />
        </div>
      </nav>
    </>
  );
}

function BottomTab({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`relative flex h-full w-full flex-col items-center justify-center gap-1 transition-colors active:scale-95 ${
        active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      {active && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-0 bottom-0 bg-gradient-to-b from-purple-500/20 via-purple-500/5 to-transparent"
          />
          <span
            aria-hidden="true"
            className="absolute top-0 h-[2.5px] w-10 rounded-b-full bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#EC4899] shadow-[0_2px_10px_rgba(168,85,247,0.85)]"
          />
        </>
      )}
      <span className={active ? 'text-[#C084FC]' : 'text-slate-400'}>{icon}</span>
      <span
        className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${
          active ? 'font-bold text-white' : 'font-medium text-slate-400'
        }`}
      >
        {label}
      </span>
    </button>
  );
}
