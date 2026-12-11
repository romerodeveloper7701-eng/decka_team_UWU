import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PepevasosBanner } from '../components/PepevasosBanner';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { useTrackback } from '../context/TrackbackContext';
import {
  COMMUNITY_CONTACTS,
  COMMUNITY_CONTRIBUTIONS,
  HIT_LIKE_U_USERS,
  MARKET_PRODUCTS,
  MARKET_SHELVES,
} from '../data/mockData';

type CommunityTab = 'artists' | 'market';

export function CommunityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useTrackback();

  const activeTab: CommunityTab = searchParams.get('tab') === 'market' ? 'market' : 'artists';
  const [query, setQuery] = useState(searchParams.get('q') ?? '');

  const artistsPanelId = useId();
  const marketPanelId = useId();
  const artistsTabId = useId();
  const marketTabId = useId();
  const artistsTabRef = useRef<HTMLButtonElement>(null);
  const marketTabRef = useRef<HTMLButtonElement>(null);

  const handleSelectTab = (tab: CommunityTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'market') {
      next.set('tab', 'market');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextTab: CommunityTab = activeTab === 'artists' ? 'market' : 'artists';
      handleSelectTab(nextTab);
      (nextTab === 'artists' ? artistsTabRef : marketTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      handleSelectTab('artists');
      artistsTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      handleSelectTab('market');
      marketTabRef.current?.focus();
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filteredContacts = useMemo(() => {
    if (!normalizedQuery) return COMMUNITY_CONTACTS;
    return COMMUNITY_CONTACTS.filter(
      (c) =>
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.handle.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const filteredHitUsers = useMemo(() => {
    if (!normalizedQuery) return HIT_LIKE_U_USERS;
    return HIT_LIKE_U_USERS.filter(
      (u) =>
        u.name.toLowerCase().includes(normalizedQuery) ||
        u.bandsLeft.some((b) => b.toLowerCase().includes(normalizedQuery)) ||
        u.bandsRight.some((b) => b.toLowerCase().includes(normalizedQuery)),
    );
  }, [normalizedQuery]);

  const filteredContributions = useMemo(() => {
    if (!normalizedQuery) return COMMUNITY_CONTRIBUTIONS;
    return COMMUNITY_CONTRIBUTIONS.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.author.toLowerCase().includes(normalizedQuery) ||
        item.tag.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const filteredShelves = useMemo(() => {
    return MARKET_SHELVES.map((shelf) => ({
      shelf,
      items: MARKET_PRODUCTS.filter(
        (product) =>
          product.shelf === shelf &&
          (!normalizedQuery ||
            product.title.toLowerCase().includes(normalizedQuery) ||
            product.description.toLowerCase().includes(normalizedQuery) ||
            product.priceLabel.toLowerCase().includes(normalizedQuery)),
      ),
    })).filter((group) => group.items.length > 0);
  }, [normalizedQuery]);

  return (
    <div className="max-w-[760px] mx-auto space-y-6">
      <h1 className="sr-only">Comunidad y Sound Market de Trackback Sound</h1>

      {/* Search bar + Sub-tabs */}
      <div className="max-w-[540px] mx-auto space-y-3.5">
        <SearchBar
          value={query}
          onChange={setQuery}
          label="Search community"
          placeholder={
            activeTab === 'artists'
              ? 'Buscar contactos, fans o contribuciones...'
              : 'Buscar merch, vinilos o artistas...'
          }
        />

        <div
          role="tablist"
          aria-label="Secciones de comunidad"
          onKeyDown={handleTabKeyDown}
          className="grid grid-cols-2 gap-3"
        >
          <button
            ref={artistsTabRef}
            id={artistsTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'artists'}
            aria-controls={artistsPanelId}
            tabIndex={activeTab === 'artists' ? 0 : -1}
            onClick={() => handleSelectTab('artists')}
            className={`h-10 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'artists'
                ? 'tb-subtab-active'
                : 'border-white/10 bg-[#151515] text-[#ABABAB] hover:text-white hover:border-white/25'
            }`}
          >
            Comunity Artists
          </button>

          <button
            ref={marketTabRef}
            id={marketTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'market'}
            aria-controls={marketPanelId}
            tabIndex={activeTab === 'market' ? 0 : -1}
            onClick={() => handleSelectTab('market')}
            className={`h-10 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'market'
                ? 'tb-subtab-active'
                : 'border-white/10 bg-[#151515] text-[#ABABAB] hover:text-white hover:border-white/25'
            }`}
          >
            Sound Market
          </button>
        </div>
      </div>

      {/* Tab 1: Comunity Artists */}
      <section
        id={artistsPanelId}
        role="tabpanel"
        aria-labelledby={artistsTabId}
        hidden={activeTab !== 'artists'}
        className="space-y-8 pt-1"
      >
        {/* Your Contacts */}
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white mb-3.5">Your Contacts</h2>
          {filteredContacts.length === 0 ? (
            <p className="text-xs text-[#777777]">No se encontraron contactos con &ldquo;{query}&rdquo;.</p>
          ) : (
            <ul className="space-y-2.5 max-w-md">
              {filteredContacts.map((contact) => (
                <li key={contact.id}>
                  <button
                    type="button"
                    onClick={() => showToast(`Chat con ${contact.name} (${contact.handle})`)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 hover:bg-white/5 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={contact.avatar}
                        alt={`Avatar de ${contact.name}`}
                        className="w-11 h-11 rounded-full object-cover ring-1 ring-white/20 shrink-0 bg-[#161616]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white leading-tight truncate">
                          {contact.name}
                        </p>
                        <p className="text-xs text-[#9A9A9A] truncate">{contact.handle}</p>
                      </div>
                    </div>

                    {contact.unreadCount && (
                      <span
                        aria-label={`${contact.unreadCount} mensajes nuevos`}
                        className="text-sm font-extrabold text-[#4ADE80] pr-1 tabular-nums"
                      >
                        +{contact.unreadCount}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Hit like U */}
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white mb-3.5">
            Hit like <span className="text-[#DB19DF]">U</span>
          </h2>
          {filteredHitUsers.length === 0 ? (
            <p className="text-xs text-[#777777]">No hay perfiles afines que coincidan con tu búsqueda.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {filteredHitUsers.map((user) => (
                <article
                  key={user.id}
                  className="rounded-2xl bg-[#161616] border border-white/8 hover:border-[#DB19DF]/45 overflow-hidden flex flex-col transition-colors"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#101010]">
                    <img
                      src={user.image}
                      alt={user.name}
                      className="w-full h-full object-cover block"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col justify-between">
                    <h3 className="text-xs font-bold text-white text-center truncate mb-2">
                      {user.name}
                    </h3>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] text-[#ABABAB] leading-tight">
                      <div className="space-y-0.5">
                        {user.bandsLeft.map((band, i) => (
                          <p key={`${user.id}-l-${i}`} className="truncate">
                            {band}
                          </p>
                        ))}
                      </div>
                      <div className="space-y-0.5 text-right">
                        {user.bandsRight.map((band, i) => (
                          <p key={`${user.id}-r-${i}`} className="truncate">
                            {band}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* PAQUETE PEPEVASOS Banner */}
        <PepevasosBanner />

        {/* Community contributions */}
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white mb-3.5">
            Community contributions
          </h2>
          {filteredContributions.length === 0 ? (
            <p className="text-xs text-[#777777]">No se encontraron contribuciones con ese término.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {filteredContributions.map((contrib) => (
                <article
                  key={contrib.id}
                  className="rounded-2xl bg-[#161616] border border-white/8 hover:border-white/20 overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => showToast(`Abriendo "${contrib.title}" por ${contrib.author}`)}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="aspect-[16/11] w-full overflow-hidden bg-[#101010]">
                      <img
                        src={contrib.image}
                        alt={contrib.title}
                        className="w-full h-full object-cover block hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3 text-center">
                      <h3 className="text-xs font-bold text-white leading-snug">
                        {contrib.title}
                      </h3>
                      <p className="mt-1 text-[10px] text-[#9A9A9A]">
                        {contrib.tag} · {contrib.author}
                      </p>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tab 2: Sound Market */}
      <section
        id={marketPanelId}
        role="tabpanel"
        aria-labelledby={marketTabId}
        hidden={activeTab !== 'market'}
        className="space-y-8 pt-1"
      >
        {filteredShelves.length === 0 ? (
          <div className="rounded-2xl bg-[#161616] border border-white/10 p-8 text-center">
            <p className="text-sm text-[#ABABAB]">
              No encontramos productos para <strong className="text-white">&ldquo;{query}&rdquo;</strong>.
            </p>
          </div>
        ) : (
          filteredShelves.map(({ shelf, items }) => (
            <div key={shelf}>
              <h2 className="text-base sm:text-lg font-bold text-white mb-3.5">{shelf}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
