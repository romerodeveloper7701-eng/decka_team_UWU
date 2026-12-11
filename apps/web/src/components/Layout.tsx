import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTrackback } from '../context/TrackbackContext';
import { CURRENT_USER } from '../data/mockData';
import { CreatePostModal } from './CreatePostModal';
import {
  CheckCircleIcon,
  CommunityIcon,
  HighlightsIcon,
  HomeIcon,
  NewsIcon,
  PlusCircleIcon,
  PlusIcon,
  TrackbackLogo,
} from './Icons';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();
  const { openCreatePost, toastMessage } = useTrackback();

  const isHome = pathname === '/';
  const isCommunity = pathname.startsWith('/community');
  const isHighlights = pathname.startsWith('/highlights');
  const isNews = pathname.startsWith('/news');
  const isProfile = pathname.startsWith('/profile');

  const navItems = [
    { to: '/', label: 'Home', active: isHome, icon: HomeIcon },
    { to: '/community', label: 'Comunity', active: isCommunity, icon: CommunityIcon },
    { to: '/highlights', label: 'Highlights', active: isHighlights, icon: HighlightsIcon },
    { to: '/news', label: 'News', active: isNews, icon: NewsIcon },
  ];

  return (
    <div className="min-h-screen flex flex-col text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-[#DB19DF] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Ir al contenido principal
      </a>

      {/* Desktop Header + Centered Horizontal Pill Navbar */}
      <header className="hidden md:block pt-5 pb-3 px-6">
        <div className="max-w-5xl mx-auto">
          {/* Top centered logo + right-aligned profile avatar */}
          <div className="relative flex items-center justify-center min-h-[44px]">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB19DF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E0E]"
            >
              <TrackbackLogo className="w-6 h-8 transition-transform group-hover:scale-105" />
              <span className="text-[22px] font-bold tracking-tight text-white">
                Trackback Sound
              </span>
            </Link>

            <Link
              to="/profile"
              aria-label={`Ir al perfil de ${CURRENT_USER.username}`}
              aria-current={isProfile ? 'page' : undefined}
              className={`absolute right-0 top-1/2 -translate-y-1/2 rounded-full p-0.5 transition-all ${
                isProfile
                  ? 'ring-2 ring-[#DB19DF]'
                  : 'ring-1 ring-white/25 hover:ring-[#DB19DF]/80'
              }`}
            >
              <img
                src={CURRENT_USER.avatar}
                alt={`Perfil de ${CURRENT_USER.username}`}
                className="w-10 h-10 rounded-full object-cover block"
              />
            </Link>
          </div>

          {/* Centered horizontal 5-item nav: + Post | Home | Comunity | Highlights | News */}
          <nav
            aria-label="Navegación principal"
            className="mt-4 flex items-center justify-center gap-2 sm:gap-3 flex-wrap"
          >
            <button
              type="button"
              onClick={openCreatePost}
              className="inline-flex items-center gap-1.5 rounded-full border border-transparent px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
            >
              <PlusCircleIcon className="w-4 h-4 text-white" />
              <span>Post</span>
            </button>

            {navItems.map(({ to, label, active, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'tb-nav-pill-active text-white'
                    : 'border-transparent text-white/85 hover:text-white hover:bg-white/6'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </Link>
            ))}
          </nav>

          {/* Subtle horizontal divider matching Figma */}
          <div className="mt-4 border-b border-white/10 max-w-3xl mx-auto" />
        </div>
      </header>

      {/* Mobile Top Bar (<md) */}
      <header className="md:hidden sticky top-0 z-30 bg-[#0E0E0E]/90 backdrop-blur-md border-b border-white/5 px-4 py-3">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            aria-label="Trackback Sound Inicio"
            className="inline-flex items-center gap-2"
          >
            <TrackbackLogo className="w-6 h-8" />
          </Link>

          <Link
            to="/profile"
            aria-label={`Ir al perfil de ${CURRENT_USER.username}`}
            aria-current={isProfile ? 'page' : undefined}
            className={`rounded-full p-0.5 ${
              isProfile ? 'ring-2 ring-[#DB19DF]' : 'ring-1 ring-white/25'
            }`}
          >
            <img
              src={CURRENT_USER.avatar}
              alt={`Perfil de ${CURRENT_USER.username}`}
              className="w-9 h-9 rounded-full object-cover block"
            />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 w-full px-4 sm:px-6 pt-5 pb-24 md:pb-14">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (<md) matching MB_Home & MB_Community */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0E0E0E]/95 backdrop-blur-md border-t border-white/10 px-4 py-2.5"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-center justify-items-center">
          <Link
            to="/"
            aria-label="Home"
            aria-current={isHome ? 'page' : undefined}
            className={`p-2 rounded-full transition-colors ${
              isHome ? 'text-[#DB19DF]' : 'text-white/90 hover:text-white'
            }`}
          >
            <HomeIcon className="w-6 h-6" />
          </Link>

          <Link
            to="/community"
            aria-label="Comunity"
            aria-current={isCommunity ? 'page' : undefined}
            className={`p-2 rounded-full transition-colors ${
              isCommunity ? 'text-[#DB19DF]' : 'text-white/90 hover:text-white'
            }`}
          >
            <CommunityIcon className="w-6 h-6" />
          </Link>

          <button
            type="button"
            onClick={openCreatePost}
            aria-label="Crear nuevo post"
            className="w-11 h-11 rounded-full bg-white text-[#0E0E0E] flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <PlusIcon className="w-6 h-6" />
          </button>

          <Link
            to="/highlights"
            aria-label="Highlights"
            aria-current={isHighlights ? 'page' : undefined}
            className={`p-2 rounded-full transition-colors ${
              isHighlights ? 'text-[#DB19DF]' : 'text-white/90 hover:text-white'
            }`}
          >
            <HighlightsIcon className="w-6 h-6" />
          </Link>

          <Link
            to="/news"
            aria-label="News"
            aria-current={isNews ? 'page' : undefined}
            className={`p-2 rounded-full transition-colors ${
              isNews ? 'text-[#DB19DF]' : 'text-white/90 hover:text-white'
            }`}
          >
            <NewsIcon className="w-6 h-6" />
          </Link>
        </div>
      </nav>

      {/* Global Create Post Modal */}
      <CreatePostModal />

      {/* Global Toast Notification (accessible aria-live) */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-20 md:bottom-6 right-4 z-50"
      >
        {toastMessage && (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#1B131E]/95 border border-[#DB19DF]/60 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
            <CheckCircleIcon className="w-4 h-4 text-[#DB19DF] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
}
