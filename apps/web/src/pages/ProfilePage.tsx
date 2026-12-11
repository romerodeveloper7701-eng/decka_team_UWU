import { useMemo, useState } from 'react';
import { FilterLinesIcon } from '../components/Icons';
import { PepevasosBanner } from '../components/PepevasosBanner';
import { PostCard } from '../components/PostCard';
import { useTrackback } from '../context/TrackbackContext';
import { CURRENT_USER, USER_PROFILE } from '../data/mockData';

export function ProfilePage() {
  const { posts } = useTrackback();
  const [expanded, setExpanded] = useState(false);

  const userPosts = useMemo(
    () => posts.filter((post) => post.author === CURRENT_USER.username),
    [posts],
  );

  const desktopSongs = expanded ? USER_PROFILE.topSongs : USER_PROFILE.topSongs.slice(0, 4);
  const desktopAlbums = expanded ? USER_PROFILE.topAlbums : USER_PROFILE.topAlbums.slice(0, 4);

  const mobileSongs = expanded ? USER_PROFILE.topSongs : USER_PROFILE.topSongs.slice(0, 6);
  const mobileAlbums = expanded ? USER_PROFILE.topAlbums : USER_PROFILE.topAlbums.slice(0, 6);

  return (
    <div className="max-w-[660px] mx-auto space-y-8">
      {/* Top 2-column Profile Header */}
      <section aria-labelledby="profile-handle-heading" className="space-y-5">
        <div className="grid grid-cols-[108px_1fr] sm:grid-cols-[185px_1fr] gap-5 sm:gap-7 items-center">
          {/* Large circular avatar */}
          <div className="flex justify-center">
            <img
              src={USER_PROFILE.avatar}
              alt={`Foto de perfil de ${USER_PROFILE.handle}`}
              className="w-26 h-26 sm:w-44 sm:h-44 rounded-full object-cover ring-1 ring-white/25 shadow-xl bg-[#161616]"
            />
          </div>

          {/* Handle + Top Genders + Top Artists */}
          <div className="min-w-0 space-y-3">
            <h1
              id="profile-handle-heading"
              className="text-base sm:text-xl font-bold text-white truncate"
            >
              {USER_PROFILE.handle}
            </h1>

            {/* Top Genders */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D4D4D4] mb-1.5">
                <h2>Top Genders</h2>
                <FilterLinesIcon className="w-3.5 h-3.5 text-[#777777]" />
              </div>
              <div className="flex flex-wrap gap-2">
                {USER_PROFILE.topGenders.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full bg-[#242424] border border-white/10 px-3.5 py-1 text-[11px] font-medium text-[#E5E5E5]"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            </div>

            {/* Top Artists */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D4D4D4] mb-1.5">
                <h2>Top Artists</h2>
                <FilterLinesIcon className="w-3.5 h-3.5 text-[#777777]" />
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-w-[270px]">
                {USER_PROFILE.topArtists.map((artist) => (
                  <div
                    key={artist.id}
                    className="relative aspect-square overflow-hidden rounded-lg bg-[#1A1A1A] border border-white/10 group"
                  >
                    <img
                      src={artist.image}
                      alt={artist.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-1.5 py-1 text-center">
                      <span className="block truncate text-[10px] font-semibold text-white">
                        {artist.name}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bio */}
        <p className="text-xs sm:text-[13px] leading-relaxed text-[#CCCCCC]">
          {USER_PROFILE.bio}
        </p>
      </section>

      {/* Top Songs & Top Albums — Desktop 2-column layout (02_APP_PROFILE.png) */}
      <section aria-label="Top Songs y Top Albums" className="hidden md:block space-y-5">
        <div className="grid grid-cols-2 gap-6">
          {/* Top Songs */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-base font-bold text-white">Top Songs</h2>
              <FilterLinesIcon className="w-4 h-4 text-[#777777]" />
            </div>
            <ul className="space-y-2.5">
              {desktopSongs.map((song) => (
                <li
                  key={song.id}
                  className="flex items-center gap-3 rounded-lg bg-[#232323]/85 border border-white/6 hover:border-white/15 px-3 py-2.5 transition-colors"
                >
                  <img
                    src={song.cover}
                    alt={`Portada de ${song.title}`}
                    className="w-10 h-10 rounded-md object-cover shrink-0 bg-[#141414]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{song.title}</p>
                    <p className="text-[11px] text-[#9A9A9A] truncate">{song.artist}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Top Albums */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-base font-bold text-white">Top Albums</h2>
              <FilterLinesIcon className="w-4 h-4 text-[#777777]" />
            </div>
            <ul className="space-y-2.5">
              {desktopAlbums.map((album) => (
                <li
                  key={album.id}
                  className="flex items-center gap-3 rounded-lg bg-[#232323]/85 border border-white/6 hover:border-white/15 px-3 py-2.5 transition-colors"
                >
                  <img
                    src={album.cover}
                    alt={`Portada del álbum ${album.title}`}
                    className="w-10 h-10 rounded-md object-cover shrink-0 bg-[#141414]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{album.title}</p>
                    <p className="text-[11px] text-[#9A9A9A] truncate">{album.artist}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex justify-center pt-1">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="min-w-[200px] rounded-full bg-gradient-to-r from-[#1A1A1A] via-[#2C2C2C] to-[#1A1A1A] border border-white/12 hover:border-[#DB19DF]/60 px-6 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {expanded ? 'Ver Menos' : 'Ver Mas'}
          </button>
        </div>
      </section>

      {/* Top Songs & Top Albums — Mobile 3-column square grid (07_MB_Profile.png) */}
      <section aria-label="Top Songs y Top Albums móvil" className="md:hidden space-y-6">
        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <h2 className="text-sm font-bold text-white">Top Songs</h2>
            <FilterLinesIcon className="w-3.5 h-3.5 text-[#777777]" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {mobileSongs.map((song) => (
              <div key={song.id} className="space-y-1">
                <div className="aspect-square overflow-hidden rounded-lg bg-[#1C1C1C] border border-white/8">
                  <img
                    src={song.cover}
                    alt={song.title}
                    className="w-full h-full object-cover block"
                  />
                </div>
                <p className="text-[11px] font-bold text-white truncate">{song.title}</p>
                <p className="text-[10px] text-[#9A9A9A] truncate">{song.artist}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <h2 className="text-sm font-bold text-white">Top Albums</h2>
            <FilterLinesIcon className="w-3.5 h-3.5 text-[#777777]" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {mobileAlbums.map((album) => (
              <div key={album.id} className="space-y-1">
                <div className="aspect-square overflow-hidden rounded-lg bg-[#1C1C1C] border border-white/8">
                  <img
                    src={album.cover}
                    alt={album.title}
                    className="w-full h-full object-cover block"
                  />
                </div>
                <p className="text-[11px] font-bold text-white truncate">{album.title}</p>
                <p className="text-[10px] text-[#9A9A9A] truncate">{album.artist}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="min-w-[170px] rounded-full bg-gradient-to-r from-[#1A1A1A] via-[#2C2C2C] to-[#1A1A1A] border border-white/12 hover:border-[#DB19DF]/60 px-6 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {expanded ? 'Ver Menos' : 'Ver Mas'}
          </button>
        </div>

        <PepevasosBanner />
      </section>

      {/* User Posts Section */}
      <section aria-labelledby="profile-posts-heading" className="pt-2 space-y-4">
        <div className="flex items-center gap-2">
          <h2 id="profile-posts-heading" className="text-base font-bold text-white">
            Posts
          </h2>
          <FilterLinesIcon className="w-4 h-4 text-[#777777]" />
        </div>

        {userPosts.length === 0 ? (
          <p className="text-xs text-[#ABABAB]">Aún no has publicado ningún post.</p>
        ) : (
          <div className="space-y-7">
            {userPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
