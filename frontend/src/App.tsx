import React, { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer.tsx';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { Navbar } from './components/Navbar.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { SiteConfigProvider } from './context/SiteConfigContext.tsx';
import { PlatformProvider, usePlatform } from './platform/PlatformContext.tsx';
import { TvFocusProvider } from './tv/TvFocusProvider.tsx';
import {
  DeviceManagementPage,
  FavoritesPage,
  ProfileSettingsPage,
  UserDashboardPage,
  WatchHistoryPage,
} from './pages/AccountPages.tsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.tsx';
import { AdminPanelPage } from './pages/admin/AdminPanelPage.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { CmsPage } from './pages/CmsPage.tsx';
import { ContentDetailsPage } from './pages/ContentDetailsPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LiveTvPage } from './pages/LiveTvPage.tsx';
import { CheckoutPage, PlansPage } from './pages/PlansAndCheckoutPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';
import { SportsPage } from './pages/SportsPage.tsx';

function readLocationUrl(useHashRouting: boolean): string {
  if (typeof window === 'undefined') return '/';
  if (useHashRouting) {
    const rawHash = window.location.hash || '#/';
    const clean = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
    return clean.startsWith('/') ? clean : `/${clean || ''}`;
  }
  return `${window.location.pathname}${window.location.search}`;
}

function AppShell() {
  const { capabilities } = usePlatform();
  const useHashRouting = capabilities.useHashRouting;

  const [locationUrl, setLocationUrl] = useState(() => readLocationUrl(useHashRouting));

  useEffect(() => {
    const onUrlEvent = () => {
      setLocationUrl(readLocationUrl(useHashRouting));
    };
    window.addEventListener('popstate', onUrlEvent);
    if (useHashRouting) {
      window.addEventListener('hashchange', onUrlEvent);
    }
    return () => {
      window.removeEventListener('popstate', onUrlEvent);
      if (useHashRouting) {
        window.removeEventListener('hashchange', onUrlEvent);
      }
    };
  }, [useHashRouting]);

  const navigate = useCallback(
    (path: string) => {
      const currentFull = readLocationUrl(useHashRouting);
      if (path === currentFull) return;
      const currentPathOnly =
        new URL(currentFull, 'http://localhost').pathname.replace(/\/+$/, '') || '/';
      const targetPathOnly =
        new URL(path, 'http://localhost').pathname.replace(/\/+$/, '') || '/';
      if (useHashRouting) {
        window.location.hash = `#${path.startsWith('/') ? path : `/${path}`}`;
      } else {
        window.history.pushState({}, '', path);
      }
      setLocationUrl(path);
      window.dispatchEvent(new CustomEvent('vexora:urlchange', { detail: { path } }));
      if (!(currentPathOnly === '/live-tv' && targetPathOnly === '/live-tv')) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [useHashRouting]
  );

  const parsed = new URL(locationUrl, 'http://localhost');
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isHeroLedRoute =
    pathname === '/' ||
    pathname === '/live-tv' ||
    pathname === '/drama' ||
    pathname === '/movies' ||
    pathname === '/series' ||
    pathname === '/sports' ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/title/');

  const renderPage = () => {
    if (pathname === '/') return <HomePage navigate={navigate} />;
    if (pathname === '/live-tv') {
      return (
        <LiveTvPage
          initialChannelSlug={parsed.searchParams.get('channel') || undefined}
          navigate={navigate}
        />
      );
    }
    if (pathname === '/movies') {
      return (
        <CatalogPage
          contentType="movie"
          initialCategory={parsed.searchParams.get('category') || undefined}
          navigate={navigate}
        />
      );
    }
    if (pathname === '/drama') {
      return (
        <CatalogPage
          contentType="drama"
          initialCategory={parsed.searchParams.get('category') || undefined}
          navigate={navigate}
        />
      );
    }
    if (pathname === '/series') {
      return (
        <CatalogPage
          contentType="series"
          initialCategory={parsed.searchParams.get('category') || undefined}
          navigate={navigate}
        />
      );
    }
    if (pathname === '/sports') return <SportsPage navigate={navigate} />;

    if (pathname.startsWith('/title/')) {
      const slug = decodeURIComponent(pathname.slice('/title/'.length));
      return <ContentDetailsPage slug={slug} navigate={navigate} />;
    }
    if (pathname.startsWith('/page/')) {
      const slug = decodeURIComponent(pathname.slice('/page/'.length));
      return <CmsPage slug={slug} navigate={navigate} />;
    }
    if (pathname.startsWith('/p/')) {
      const slug = decodeURIComponent(pathname.slice('/p/'.length));
      return <CmsPage slug={slug} navigate={navigate} />;
    }
    if (pathname === '/search') {
      return <SearchPage initialQuery={parsed.searchParams.get('q') || ''} navigate={navigate} />;
    }
    if (pathname === '/login') return <LoginPage navigate={navigate} />;
    if (pathname === '/register') return <RegisterPage navigate={navigate} />;
    if (pathname === '/plans') return <PlansPage navigate={navigate} />;
    if (pathname.startsWith('/checkout/')) {
      const id = Number(pathname.slice('/checkout/'.length));
      return <CheckoutPage packageId={id} navigate={navigate} />;
    }
    if (pathname === '/dashboard') return <UserDashboardPage navigate={navigate} />;
    if (pathname === '/profile') return <ProfileSettingsPage navigate={navigate} />;
    if (pathname === '/history') return <WatchHistoryPage navigate={navigate} />;
    if (pathname === '/favorites') return <FavoritesPage navigate={navigate} />;
    if (pathname === '/devices') return <DeviceManagementPage navigate={navigate} />;

    if (pathname === '/admin/login') return <AdminLoginPage navigate={navigate} />;
    if (pathname === '/admin') return <AdminEntryRedirect navigate={navigate} />;
    if (pathname.startsWith('/admin/')) {
      const section = pathname.slice('/admin/'.length);
      return <AdminPanelPage section={section} navigate={navigate} />;
    }

    return <HomePage navigate={navigate} />;
  };

  return (
    <TvFocusProvider currentPath={pathname} navigate={navigate}>
      <div
        data-native-transparent={!isAdminRoute ? 'true' : undefined}
        className={`flex min-h-screen flex-col text-[#F4F6FA] ${
          isAdminRoute ? 'bg-[#0A0A0D]' : 'bg-[#0A0A0D] android-mobile-bg pb-16 md:pb-0'
        }`}
      >
        <Navbar currentPath={pathname} navigate={navigate} />
        <div className={`flex-1 ${!isAdminRoute && !isHeroLedRoute ? 'pt-3 xl:pt-20' : ''}`}>
          {renderPage()}
        </div>
        {!isAdminRoute && <Footer navigate={navigate} />}
        {!isAdminRoute && <MobileBottomNav currentPath={pathname} navigate={navigate} />}
      </div>
    </TvFocusProvider>
  );
}

function AdminEntryRedirect({ navigate }: { navigate: (path: string) => void }) {
  const { user, isAdmin, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    navigate(user && isAdmin ? '/admin/dashboard' : '/admin/login');
  }, [loading, user, isAdmin, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-xs font-medium text-slate-500">
      Checking administrator session...
    </div>
  );
}

export default function App() {
  return (
    <PlatformProvider>
      <SiteConfigProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </SiteConfigProvider>
    </PlatformProvider>
  );
}
