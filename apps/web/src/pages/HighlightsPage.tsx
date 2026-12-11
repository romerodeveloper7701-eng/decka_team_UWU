import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PepevasosBanner } from '../components/PepevasosBanner';
import { SearchBar } from '../components/SearchBar';
import { AOTY_ALBUMS, FEATURED_AOTY, GENIUS_LYRICS } from '../data/mockData';
import type { AotyAlbum } from '../types/trackback';

type HighlightsTab = 'aoty' | 'genius';

function ScoreBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-semibold text-white/90">
        <span className="tabular-nums">{value}%</span>
        <span className="sr-only">{label}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-white transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function AlbumScoreCard({ album }: { album: AotyAlbum }) {
  const target = album.lyricId ? `/highlights/lyrics/${album.lyricId}` : '/highlights?tab=genius';
  return (
    <article className="group flex flex-col">
      <Link
        to={target}
        className="block space-y-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB19DF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E0E]"
      >
        <div className="aspect-square w-full overflow-hidden rounded-xl bg-[#161616] border border-white/10 group-hover:border-[#DB19DF]/60 transition-colors">
          <img
            src={album.cover}
            alt={`${album.artist} — ${album.title}`}
            className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-200"
            loading="lazy"
          />
        </div>

        <div className="space-y-0.5">
          <h3 className="text-xs sm:text-[13px] font-bold text-white leading-tight truncate">
            {album.artist}
          </h3>
          <p className="text-[11px] text-[#9A9A9A] truncate">{album.title}</p>
        </div>

        <div className="space-y-1.5 pt-0.5">
          <ScoreBar value={album.criticScore} label={`Critic score de ${album.title}`} />
          <ScoreBar value={album.userScore} label={`User score de ${album.title}`} />
        </div>
      </Link>
    </article>
  );
}

export function HighlightsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: HighlightsTab = searchParams.get('tab') === 'genius' ? 'genius' : 'aoty';

  const [query, setQuery] = useState('');

  const aotyTabId = useId();
  const geniusTabId = useId();
  const aotyPanelId = useId();
  const geniusPanelId = useId();
  const aotyTabRef = useRef<HTMLButtonElement>(null);
  const geniusTabRef = useRef<HTMLButtonElement>(null);

  const handleSelectTab = (tab: HighlightsTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'genius') {
      next.set('tab', 'genius');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextTab: HighlightsTab = activeTab === 'aoty' ? 'genius' : 'aoty';
      handleSelectTab(nextTab);
      (nextTab === 'aoty' ? aotyTabRef : geniusTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      handleSelectTab('aoty');
      aotyTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      handleSelectTab('genius');
      geniusTabRef.current?.focus();
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const showHero = useMemo(() => {
    if (!normalizedQuery) return true;
    return (
      FEATURED_AOTY.artist.toLowerCase().includes(normalizedQuery) ||
      FEATURED_AOTY.title.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredAlbums = useMemo(() => {
    if (!normalizedQuery) return AOTY_ALBUMS;
    return AOTY_ALBUMS.filter(
      (a) =>
        a.artist.toLowerCase().includes(normalizedQuery) ||
        a.title.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const filteredLyrics = useMemo(() => {
    if (!normalizedQuery) return GENIUS_LYRICS;
    return GENIUS_LYRICS.filter(
      (l) =>
        l.artist.toLowerCase().includes(normalizedQuery) ||
        l.album.toLowerCase().includes(normalizedQuery) ||
        l.title.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  return (
    <div className="max-w-[740px] mx-auto space-y-7">
      <h1 className="sr-only">Highlights — Album Of The Year y Genius</h1>

      {/* Search bar + Sub-tabs */}
      <div className="max-w-[540px] mx-auto space-y-3.5">
        <SearchBar
          value={query}
          onChange={setQuery}
          label="Search highlights"
          placeholder={
            activeTab === 'aoty' ? 'Buscar álbum o artista...' : 'Buscar canción o letra en Genius...'
          }
        />

        <div
          role="tablist"
          aria-label="Secciones de Highlights"
          onKeyDown={handleTabKeyDown}
          className="grid grid-cols-2 gap-3"
        >
          <button
            ref={aotyTabRef}
            id={aotyTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'aoty'}
            aria-controls={aotyPanelId}
            tabIndex={activeTab === 'aoty' ? 0 : -1}
            onClick={() => handleSelectTab('aoty')}
            className={`h-10 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'aoty'
                ? 'tb-subtab-active'
                : 'border-white/10 bg-[#151515] text-[#ABABAB] hover:text-white hover:border-white/25'
            }`}
          >
            Album Of The Year
          </button>

          <button
            ref={geniusTabRef}
            id={geniusTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'genius'}
            aria-controls={geniusPanelId}
            tabIndex={activeTab === 'genius' ? 0 : -1}
            onClick={() => handleSelectTab('genius')}
            className={`h-10 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'genius'
                ? 'tb-subtab-active'
                : 'border-white/10 bg-[#151515] text-[#ABABAB] hover:text-white hover:border-white/25'
            }`}
          >
            Genius
          </button>
        </div>
      </div>

      {/* Tab 1: Album Of The Year (04b_APP_HIGHLIGHTS_Desktop1.png) */}
      <section
        id={aotyPanelId}
        role="tabpanel"
        aria-labelledby={aotyTabId}
        hidden={activeTab !== 'aoty'}
        className="space-y-11 pt-2"
      >
        {showHero && (
          <div className="flex flex-col items-center">
            <Link
              to={`/highlights/lyrics/${FEATURED_AOTY.lyricId ?? 'hell-you-call-a-dream'}`}
              className="w-[185px] sm:w-[210px] space-y-3 group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB19DF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E0E]"
            >
              <div className="aspect-square w-full overflow-hidden rounded-xl tb-hero-glow bg-[#161616] border border-white/20">
                <img
                  src={FEATURED_AOTY.cover}
                  alt={`${FEATURED_AOTY.artist} — ${FEATURED_AOTY.title} (Album Of The Year)`}
                  className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-white leading-tight">
                  {FEATURED_AOTY.artist}
                </h2>
                <p className="text-xs text-[#9A9A9A]">{FEATURED_AOTY.title}</p>
              </div>

              <div className="space-y-2">
                <ScoreBar
                  value={FEATURED_AOTY.criticScore}
                  label={`Critic Score de ${FEATURED_AOTY.title}`}
                />
                <ScoreBar
                  value={FEATURED_AOTY.userScore}
                  label={`User Score de ${FEATURED_AOTY.title}`}
                />
              </div>
            </Link>
          </div>
        )}

        {filteredAlbums.length === 0 ? (
          <p className="text-center text-xs text-[#777777]">
            No se encontraron álbumes que coincidan con &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-7">
            {filteredAlbums.map((album) => (
              <AlbumScoreCard key={album.id} album={album} />
            ))}
          </div>
        )}
      </section>

      {/* Tab 2: Genius (04c_APP_HIGHLIGHTS_Desktop2.png) */}
      <section
        id={geniusPanelId}
        role="tabpanel"
        aria-labelledby={geniusTabId}
        hidden={activeTab !== 'genius'}
        className="max-w-[540px] mx-auto space-y-7 pt-1"
      >
        {filteredLyrics.length === 0 ? (
          <p className="text-center text-xs text-[#777777]">
            No se encontraron letras para &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <ul className="space-y-4">
            {filteredLyrics.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/highlights/lyrics/${item.id}`}
                  className="group flex items-center gap-4 sm:gap-5 rounded-2xl p-2 -mx-2 hover:bg-white/5 transition-colors"
                >
                  <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-[#161616] border border-white/10 shrink-0">
                    <img
                      src={item.cover}
                      alt={`Portada de ${item.album} por ${item.artist}`}
                      className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                    />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-white leading-tight group-hover:text-[#DB19DF] transition-colors">
                      {item.artist}
                    </h2>
                    <p className="text-xs text-[#8F8F8F] truncate">{item.album}</p>
                    <p className="text-sm font-semibold text-white/95 truncate">{item.title}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <PepevasosBanner />
      </section>
    </div>
  );
}
