import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon } from '../components/Icons';
import { GENIUS_LYRICS } from '../data/mockData';

export function LyricDetailPage() {
  const { id } = useParams<{ id: string }>();

  const lyric = useMemo(
    () => GENIUS_LYRICS.find((item) => item.id === id) ?? GENIUS_LYRICS[3],
    [id],
  );

  const otherTracks = useMemo(
    () => GENIUS_LYRICS.filter((item) => item.id !== lyric.id),
    [lyric.id],
  );

  return (
    <div className="max-w-[660px] mx-auto space-y-8">
      <div>
        <Link
          to="/highlights?tab=genius"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ABABAB] hover:text-white transition-colors"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span>Volver a Genius</span>
        </Link>
      </div>

      {/* Red-to-dark gradient header card faithful to Desktop - 3 (04_APP_HIGHLIGHTS.png) */}
      <header className="tb-lyric-banner rounded-xl border border-white/10 px-6 py-9 sm:py-11 text-center shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {lyric.bannerTitle ?? lyric.title}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-white/80">
            {lyric.artist} · <span className="text-white/65">{lyric.album}</span>
          </p>
        </div>
      </header>

      {/* Formatted Lyrics Body */}
      <article
        aria-label={`Letra de ${lyric.title}`}
        className="max-w-[520px] mx-auto space-y-6 text-center"
      >
        {lyric.verses.map((verse) => (
          <section key={verse.section} className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#DB19DF]/90">
              {verse.section}
            </h2>
            <div className="space-y-1 text-sm sm:text-[15px] leading-relaxed text-[#E2E2E2]">
              {verse.lines.map((line, index) => (
                <p key={`${verse.section}-${index}`}>{line}</p>
              ))}
            </div>
          </section>
        ))}
      </article>

      {/* Quick switch to other Genius songs */}
      <section aria-labelledby="more-genius-heading" className="pt-6 border-t border-white/10">
        <h2 id="more-genius-heading" className="text-xs font-semibold uppercase tracking-wider text-[#ABABAB] mb-3">
          Más letras en Genius
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {otherTracks.map((track) => (
            <Link
              key={track.id}
              to={`/highlights/lyrics/${track.id}`}
              className="flex items-center gap-3 rounded-xl bg-[#161616] border border-white/8 hover:border-[#DB19DF]/50 p-2.5 transition-colors"
            >
              <img
                src={track.cover}
                alt={track.album}
                className="w-11 h-11 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{track.title}</p>
                <p className="text-[11px] text-[#9A9A9A] truncate">
                  {track.artist} · {track.album}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
