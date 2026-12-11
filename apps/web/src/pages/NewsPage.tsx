import { useMemo, useState } from 'react';
import { PostCard } from '../components/PostCard';
import { useTrackback } from '../context/TrackbackContext';
import type { NoticeCategory } from '../types/trackback';

type NewsFilter = 'All Notices' | NoticeCategory;

const FILTERS: NewsFilter[] = ['All Notices', 'Albums', 'Live', 'General'];

export function NewsPage() {
  const { posts, openCreatePost } = useTrackback();
  const [activeFilter, setActiveFilter] = useState<NewsFilter>('All Notices');

  const noticePosts = useMemo(() => {
    const onlyNotices = posts.filter((post) => post.isNewNotice);
    if (activeFilter === 'All Notices') return onlyNotices;
    return onlyNotices.filter((post) => post.noticeCategory === activeFilter);
  }, [posts, activeFilter]);

  return (
    <section aria-labelledby="news-heading" className="max-w-[600px] mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 id="news-heading" className="text-xl font-bold text-white">
              News
            </h1>
            <span className="rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              New Notice
            </span>
          </div>
          <p className="text-xs text-[#ABABAB] mt-1">
            Estrenos, rankings editoriales y anuncios en vivo de la escena musical.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreatePost}
          className="rounded-full bg-[#1E1621] border border-[#DB19DF]/50 hover:border-[#DB19DF] px-4 py-1.5 text-xs font-semibold text-[#DB19DF] transition-colors cursor-pointer"
        >
          + Publicar Notice
        </button>
      </div>

      {/* Quick category filters */}
      <div
        role="group"
        aria-label="Filtrar noticias por categoría"
        className="flex items-center gap-2 mb-6 flex-wrap"
      >
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveFilter(filter)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'tb-subtab-active'
                  : 'border-white/10 bg-[#161616] text-[#ABABAB] hover:text-white hover:border-white/25'
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {noticePosts.length === 0 ? (
        <div className="rounded-2xl bg-[#161616] border border-white/10 p-8 text-center">
          <p className="text-sm text-[#ABABAB]">
            No hay noticias en la categoría <strong className="text-white">{activeFilter}</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {noticePosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
