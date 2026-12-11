import { useId, useState, type FormEvent } from 'react';
import { useTrackback } from '../context/TrackbackContext';
import type { Post } from '../types/trackback';
import { sanitizeImageSrc } from '../utils/sanitizeImageSrc';
import { BookmarkIcon, ChargeIcon, CommentIcon, ShareIcon } from './Icons';

interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  const { toggleCharge, toggleBookmark, addComment, showToast } = useTrackback();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const commentsRegionId = useId();
  const commentInputId = useId();
  const safePostImage = sanitizeImageSrc(post.image);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Fallback gracefully when clipboard permissions are restricted
    }
    showToast('Enlace copiado');
  };

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText('');
  };

  return (
    <article className="pb-7 border-b border-white/10 last:border-b-0">
      {/* Header row */}
      <header className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={post.avatar}
            alt={`Avatar de ${post.author}`}
            className="w-10 h-10 rounded-full object-cover ring-1 ring-white/20 shrink-0 bg-[#161616]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[15px] font-bold text-white leading-tight truncate">
                {post.author}
              </h2>
              <span className="text-[11px] text-[#777777]">{post.createdAt}</span>
            </div>
            <p className="text-xs sm:text-[13px] text-[#ABABAB] leading-snug truncate">
              {post.subtitle}
            </p>
          </div>
        </div>

        {post.isNewNotice && (
          <span className="shrink-0 rounded-full bg-[#7C3AED] px-3.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            New Notice
          </span>
        )}
      </header>

      {/* Main row: left 4-action vertical rail + media/body */}
      <div className="grid grid-cols-[42px_1fr] gap-2.5 sm:gap-3.5 items-start">
        {/* Vertical action rail */}
        <div
          className="flex flex-col items-center gap-3.5 pt-1 text-white/90"
          role="group"
          aria-label={`Acciones para publicación de ${post.author}`}
        >
          <button
            type="button"
            onClick={() => toggleCharge(post.id)}
            aria-pressed={post.isCharged}
            aria-label={post.isCharged ? `Quitar Charge (${post.charges})` : `Dar Charge (${post.charges})`}
            className={`group flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
              post.isCharged ? 'text-[#DB19DF]' : 'text-white/90 hover:text-[#DB19DF]'
            }`}
          >
            <ChargeIcon className="w-6 h-6" filled={post.isCharged} />
            <span className="text-[10px] font-semibold tabular-nums text-[#ABABAB] group-hover:text-white">
              {post.charges}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            aria-expanded={commentsOpen}
            aria-controls={commentsRegionId}
            aria-label={`Comentarios (${post.comments.length})`}
            className={`group flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
              commentsOpen ? 'text-[#DB19DF]' : 'text-white/90 hover:text-white'
            }`}
          >
            <CommentIcon className="w-6 h-6" />
            {post.comments.length > 0 && (
              <span className="text-[10px] font-semibold tabular-nums text-[#ABABAB]">
                {post.comments.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleBookmark(post.id)}
            aria-pressed={post.isBookmarked}
            aria-label={post.isBookmarked ? 'Quitar de guardados' : 'Guardar publicación'}
            className={`transition-colors cursor-pointer ${
              post.isBookmarked ? 'text-[#DB19DF]' : 'text-white/90 hover:text-white'
            }`}
          >
            <BookmarkIcon className="w-6 h-6" filled={post.isBookmarked} />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Compartir publicación"
            className="text-white/90 hover:text-white transition-colors cursor-pointer"
          >
            <ShareIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Media + Body + Inline comments */}
        <div className="min-w-0">
          {safePostImage && (
            <div className="overflow-hidden rounded-xl bg-[#161616] border border-white/8">
              <img
                src={safePostImage}
                alt={post.imageAlt || post.subtitle}
                referrerPolicy="no-referrer"
                className="w-full h-auto max-h-[380px] object-cover block"
              />
            </div>
          )}

          <p className="mt-3.5 text-[14px] sm:text-[15px] leading-relaxed text-[#CFCFCF] whitespace-pre-line">
            {post.body}
          </p>

          {post.footnote && (
            <p className="mt-3 text-[13px] sm:text-[14px] text-[#ABABAB]">{post.footnote}</p>
          )}

          {/* Collapsible inline comments */}
          <div id={commentsRegionId} hidden={!commentsOpen} className="mt-4">
            <div className="rounded-xl bg-[#141414] border border-white/10 p-3.5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#ABABAB]">
                Comentarios ({post.comments.length})
              </h3>

              {post.comments.length === 0 ? (
                <p className="text-xs text-[#777777]">
                  Sé el primero en comentar esta publicación.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {post.comments.map((comment) => (
                    <li key={comment.id} className="flex items-start gap-2.5">
                      <img
                        src={comment.avatar}
                        alt={`Avatar de ${comment.author}`}
                        className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-white/15"
                      />
                      <div className="min-w-0 flex-1 rounded-lg bg-[#1B1B1B] px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {comment.author}
                          </span>
                          <span className="text-[10px] text-[#777777] shrink-0">
                            {comment.createdAt}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#D4D4D4] leading-relaxed">
                          {comment.content}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
                <label htmlFor={commentInputId} className="sr-only">
                  Escribe un comentario
                </label>
                <input
                  id={commentInputId}
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Añade un comentario..."
                  maxLength={300}
                  className="flex-1 h-9 rounded-full bg-[#1B1B1B] border border-white/10 px-3.5 text-xs text-white placeholder:text-[#777777] focus:border-[#DB19DF]/65 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="h-9 rounded-full bg-[#1E1621] border border-[#DB19DF]/50 px-4 text-xs font-semibold text-[#DB19DF] hover:bg-[#DB19DF]/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Enviar
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
