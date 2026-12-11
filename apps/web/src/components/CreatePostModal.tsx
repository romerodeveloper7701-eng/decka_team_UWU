import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTrackback } from '../context/TrackbackContext';
import { COMPOSER_IMAGE_PRESETS } from '../data/mockData';
import type { NoticeCategory } from '../types/trackback';
import { isSafeImageSrc, sanitizeImageSrc } from '../utils/sanitizeImageSrc';
import { CloseIcon } from './Icons';

interface FormErrors {
  subtitle?: string;
  body?: string;
  customUrl?: string;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function CreatePostModal() {
  const { isCreatePostOpen, closeCreatePost, createPost } = useTrackback();

  const [subtitle, setSubtitle] = useState('');
  const [body, setBody] = useState('');
  const [footnote, setFootnote] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string>(COMPOSER_IMAGE_PRESETS[0].path);
  const [customUrl, setCustomUrl] = useState('');
  const [isNewNotice, setIsNewNotice] = useState(false);
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('Albums');
  const [errors, setErrors] = useState<FormErrors>({});

  const modalRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const headingId = useId();
  const subtitleId = useId();
  const bodyId = useId();
  const footnoteId = useId();
  const customUrlId = useId();
  const noticeCheckId = useId();
  const categoryId = useId();

  const resetForm = useCallback(() => {
    setSubtitle('');
    setBody('');
    setFootnote('');
    setSelectedPreset(COMPOSER_IMAGE_PRESETS[0].path);
    setCustomUrl('');
    setIsNewNotice(false);
    setNoticeCategory('Albums');
    setErrors({});
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    closeCreatePost();
  }, [resetForm, closeCreatePost]);

  useEffect(() => {
    if (isCreatePostOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      // Move focus to the first field once mounted
      const frame = window.requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isCreatePostOpen]);

  useEffect(() => {
    if (!isCreatePostOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => !el.hasAttribute('hidden') && el.getClientRects().length > 0);

        if (focusableElements.length === 0) {
          e.preventDefault();
          modalRef.current.focus();
          return;
        }

        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];
        const activeElement = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!activeElement || activeElement === first || !modalRef.current.contains(activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!activeElement || activeElement === last || !modalRef.current.contains(activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreatePostOpen, handleClose]);

  if (!isCreatePostOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (!subtitle.trim()) {
      nextErrors.subtitle = 'Escribe un título o subtítulo para tu post.';
    }
    if (!body.trim()) {
      nextErrors.body = 'Escribe el contenido de tu publicación.';
    }
    if (customUrl.trim() && !isSafeImageSrc(customUrl)) {
      nextErrors.customUrl =
        'Usa una URL válida que empiece con https:// o /assets/ sin traversal ni credenciales (máx. 500 caracteres).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const finalImage = customUrl.trim()
      ? sanitizeImageSrc(customUrl)
      : sanitizeImageSrc(selectedPreset);

    createPost({
      subtitle,
      body,
      footnote,
      image: finalImage,
      isNewNotice,
      noticeCategory: isNewNotice ? noticeCategory : undefined,
    });
    resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#161616] border border-white/12 p-5 sm:p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <h2 id={headingId} className="text-lg font-bold text-white">
            Nueva publicación
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar modal de nueva publicación"
            className="rounded-full p-1.5 text-[#ABABAB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {/* Subtitle / title */}
          <div>
            <label htmlFor={subtitleId} className="block text-xs font-semibold text-[#D4D4D4] mb-1.5">
              Título / Subtítulo <span aria-hidden="true" className="text-[#DB19DF]">*</span>
            </label>
            <input
              ref={titleInputRef}
              id={subtitleId}
              type="text"
              value={subtitle}
              onChange={(e) => {
                setSubtitle(e.target.value);
                if (errors.subtitle) setErrors((prev) => ({ ...prev, subtitle: undefined }));
              }}
              required
              maxLength={240}
              aria-required="true"
              aria-invalid={!!errors.subtitle}
              aria-describedby={errors.subtitle ? `${subtitleId}-error` : undefined}
              placeholder="Ej. Porque Keep Me Fed es una obra maestra"
              className="w-full h-10 rounded-xl bg-[#101010] border border-white/12 px-3.5 text-sm text-white placeholder:text-[#777777] focus:border-[#DB19DF] focus:outline-none"
            />
            {errors.subtitle && (
              <p id={`${subtitleId}-error`} role="alert" className="mt-1 text-xs text-[#F472B6]">
                {errors.subtitle}
              </p>
            )}
          </div>

          {/* Body */}
          <div>
            <label htmlFor={bodyId} className="block text-xs font-semibold text-[#D4D4D4] mb-1.5">
              Contenido <span aria-hidden="true" className="text-[#DB19DF]">*</span>
            </label>
            <textarea
              id={bodyId}
              rows={3}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (errors.body) setErrors((prev) => ({ ...prev, body: undefined }));
              }}
              required
              maxLength={4000}
              aria-required="true"
              aria-invalid={!!errors.body}
              aria-describedby={errors.body ? `${bodyId}-error` : undefined}
              placeholder="Comparte tu reseña, banda favorita o noticia musical..."
              className="w-full rounded-xl bg-[#101010] border border-white/12 p-3 text-sm text-white placeholder:text-[#777777] focus:border-[#DB19DF] focus:outline-none resize-y"
            />
            {errors.body && (
              <p id={`${bodyId}-error`} role="alert" className="mt-1 text-xs text-[#F472B6]">
                {errors.body}
              </p>
            )}
          </div>

          {/* Optional footnote */}
          <div>
            <label htmlFor={footnoteId} className="block text-xs font-semibold text-[#D4D4D4] mb-1.5">
              Nota adicional (opcional)
            </label>
            <input
              id={footnoteId}
              type="text"
              value={footnote}
              onChange={(e) => setFootnote(e.target.value)}
              maxLength={280}
              placeholder="// comentario corto al pie"
              className="w-full h-9 rounded-xl bg-[#101010] border border-white/12 px-3.5 text-xs text-white placeholder:text-[#777777] focus:border-[#DB19DF] focus:outline-none"
            />
          </div>

          {/* Local cover presets */}
          <fieldset>
            <legend className="block text-xs font-semibold text-[#D4D4D4] mb-2">
              Imagen de portada (assets locales)
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {COMPOSER_IMAGE_PRESETS.map((preset) => {
                const isSelected = selectedPreset === preset.path && !customUrl.trim();
                return (
                  <button
                    key={preset.path}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(preset.path);
                      setCustomUrl('');
                    }}
                    aria-pressed={isSelected}
                    className={`group relative overflow-hidden rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#DB19DF] ring-1 ring-[#DB19DF]'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <img
                      src={preset.path}
                      alt={preset.label}
                      className="w-full h-16 object-cover block"
                    />
                    <span className="block truncate bg-[#101010]/90 px-1.5 py-1 text-[10px] text-[#D4D4D4]">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedPreset('');
                setCustomUrl('');
              }}
              className={`mt-2 text-[11px] font-medium underline-offset-2 hover:underline cursor-pointer ${
                !selectedPreset && !customUrl.trim() ? 'text-[#DB19DF]' : 'text-[#ABABAB]'
              }`}
            >
              Publicar sin imagen
            </button>
          </fieldset>

          {/* Optional custom image URL */}
          <div>
            <label htmlFor={customUrlId} className="block text-xs font-semibold text-[#D4D4D4] mb-1.5">
              O pega una URL de imagen (opcional)
            </label>
            <input
              id={customUrlId}
              type="url"
              value={customUrl}
              onChange={(e) => {
                setCustomUrl(e.target.value);
                if (errors.customUrl) setErrors((prev) => ({ ...prev, customUrl: undefined }));
              }}
              maxLength={500}
              aria-invalid={!!errors.customUrl}
              aria-describedby={errors.customUrl ? `${customUrlId}-error` : undefined}
              placeholder="https://... o /assets/..."
              className="w-full h-9 rounded-xl bg-[#101010] border border-white/12 px-3.5 text-xs text-white placeholder:text-[#777777] focus:border-[#DB19DF] focus:outline-none"
            />
            {errors.customUrl && (
              <p id={`${customUrlId}-error`} role="alert" className="mt-1 text-xs text-[#F472B6]">
                {errors.customUrl}
              </p>
            )}
          </div>

          {/* New Notice toggle */}
          <div className="rounded-xl bg-[#121212] border border-white/10 p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={noticeCheckId} className="text-xs font-semibold text-white cursor-pointer">
                Marcar como <span className="inline-block ml-1 rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10px]">New Notice</span>
                <span className="block text-[11px] font-normal text-[#ABABAB] mt-0.5">
                  También aparecerá destacado en la pestaña News.
                </span>
              </label>
              <input
                id={noticeCheckId}
                type="checkbox"
                checked={isNewNotice}
                onChange={(e) => setIsNewNotice(e.target.checked)}
                className="h-4 w-4 accent-[#7C3AED] rounded cursor-pointer"
              />
            </div>

            {isNewNotice && (
              <div>
                <label htmlFor={categoryId} className="block text-[11px] font-medium text-[#ABABAB] mb-1">
                  Categoría de noticia
                </label>
                <select
                  id={categoryId}
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value as NoticeCategory)}
                  className="w-full h-9 rounded-lg bg-[#1A1A1A] border border-white/12 px-3 text-xs text-white focus:border-[#DB19DF] focus:outline-none"
                >
                  <option value="Albums">Albums</option>
                  <option value="Live">Live</option>
                  <option value="General">General</option>
                </select>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-[#D4D4D4] hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#DB19DF] hover:bg-[#c514c8] px-5 py-2 text-xs font-bold text-white shadow-lg shadow-[#DB19DF]/25 transition-colors cursor-pointer"
            >
              Publicar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
