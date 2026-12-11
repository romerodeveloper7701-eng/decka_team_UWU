import { PostCard } from '../components/PostCard';
import { useTrackback } from '../context/TrackbackContext';

export function HomePage() {
  const { posts, openCreatePost } = useTrackback();

  return (
    <section aria-labelledby="home-feed-heading" className="max-w-[600px] mx-auto">
      <h1 id="home-feed-heading" className="sr-only">
        Feed principal de Trackback Sound
      </h1>

      {posts.length === 0 ? (
        <div className="rounded-2xl bg-[#161616] border border-white/10 p-8 text-center space-y-3">
          <p className="text-sm text-[#ABABAB]">Todavía no hay publicaciones en el feed.</p>
          <button
            type="button"
            onClick={openCreatePost}
            className="rounded-full bg-[#DB19DF] px-5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Crear primera publicación
          </button>
        </div>
      ) : (
        <div className="space-y-7">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
