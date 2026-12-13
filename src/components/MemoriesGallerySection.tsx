import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Play, X } from 'lucide-react';
import type { MemoryCategory, MemoryItem } from '../types/story.ts';
import { SecureImage, useSecureMediaUrl } from './SecureMedia.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatDigits, pickText } from '../i18n/translations.ts';

interface MemoriesGallerySectionProps {
  categories: MemoryCategory[];
  memories: MemoryItem[];
}

function VideoModal({
  video,
  categories,
  onClose,
}: {
  video: MemoryItem | null;
  categories: MemoryCategory[];
  onClose: () => void;
}) {
  const { lang, t } = useLanguage();
  const isDirectVideo =
    video &&
    (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(video.mediaUrl) ||
      video.storageFilename.endsWith('.mp4') ||
      video.storageFilename.endsWith('.webm'));
  const { resolvedUrl } = useSecureMediaUrl(video?.mediaUrl);

  useEffect(() => {
    if (!video) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [video, onClose]);

  if (!video) return null;

  const matchedCat = categories.find((c) => c.name === video.category);
  const catLabel = pickText(video.category, video.categoryBn || matchedCat?.nameBn, lang);
  const title = pickText(video.title, video.titleBn, lang);
  const caption = pickText(video.caption, video.captionBn, lang);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#140B10]/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative w-full max-w-4xl glass-wine rounded-2xl overflow-hidden shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video viewer"
          className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 text-[#F4E9E9] hover:text-[#D4AF70] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="aspect-video bg-[#140B10] relative flex items-center justify-center">
          {isDirectVideo && resolvedUrl ? (
            <video
              src={resolvedUrl}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="relative w-full h-full overflow-hidden">
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full h-full"
              >
                <SecureImage
                  src={video.mediaUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </motion.div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#140B10]/85 via-transparent to-transparent flex items-end p-6">
                <p className="text-xs text-[#E7A6B9]">{t.gallery.videoPreviewNote}</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-6">
          <p className="text-xs text-[#D4AF70] mb-1">
            {catLabel ? `${catLabel} · ` : ''}
            {formatDigits(video.memoryDate, lang)}
          </p>
          <h3 className="font-serif text-2xl text-[#F4E9E9]">{title}</h3>
          {caption && (
            <p className="mt-2 text-sm text-[#F4E9E9]/80 leading-relaxed">{caption}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function MemoriesGallerySection({
  categories,
  memories,
}: MemoriesGallerySectionProps) {
  const { lang, t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeVideo, setActiveVideo] = useState<MemoryItem | null>(null);

  const photos = useMemo(
    () => memories.filter((m) => m.mediaType !== 'video'),
    [memories],
  );
  const videos = useMemo(
    () => memories.filter((m) => m.mediaType === 'video'),
    [memories],
  );

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'All') return photos;
    return photos.filter((p) => p.category === activeCategory);
  }, [photos, activeCategory]);

  const filterTabs = useMemo(() => {
    return [
      { key: 'All', label: t.gallery.all },
      ...categories.map((c) => ({
        key: c.name,
        label: pickText(c.name, c.nameBn, lang),
      })),
    ];
  }, [categories, lang, t.gallery.all]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredPhotos.length,
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredPhotos.length) % filteredPhotos.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, filteredPhotos.length]);

  const currentPhoto =
    lightboxIndex !== null ? filteredPhotos[lightboxIndex] ?? null : null;

  function resolveCategoryLabel(item: MemoryItem) {
    const matchedCat = categories.find((c) => c.name === item.category);
    return pickText(item.category, item.categoryBn || matchedCat?.nameBn, lang);
  }

  return (
    <section id="memories" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
              {t.gallery.kicker}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
              {t.gallery.title}
            </h2>
          </div>

          {categories.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter memories by category"
              className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#3B202D]/55 border border-[#D4AF70]/20"
            >
              {filterTabs.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.key}
                  onClick={() => {
                    setActiveCategory(cat.key);
                    setLightboxIndex(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                    activeCategory === cat.key
                      ? 'bg-[#D4AF70] text-[#24151D]'
                      : 'text-[#F4E9E9]/75 hover:text-[#F4E9E9]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredPhotos.length === 0 ? (
          <div className="glass-wine rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
              <ImageIcon className="w-5 h-5 text-[#D4AF70]" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-2xl text-[#F4E9E9]">{t.gallery.emptyTitle}</p>
            <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
              {t.gallery.emptyBody}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPhotos.map((photo, index) => {
              const title = pickText(photo.title, photo.titleBn, lang);
              const caption = pickText(photo.caption, photo.captionBn, lang);
              const catLabel = resolveCategoryLabel(photo);
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: Math.min(index * 0.06, 0.25) }}
                  className={`group text-left glass-wine rounded-2xl overflow-hidden transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#D4AF70] ${
                    index === 0 && filteredPhotos.length > 2 ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative overflow-hidden bg-[#1B0F15] ${
                      index === 0 && filteredPhotos.length > 2
                        ? 'aspect-[16/9]'
                        : 'aspect-[4/3]'
                    }`}
                  >
                    <SecureImage
                      src={photo.mediaUrl}
                      alt={title}
                      fallbackTitle={title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#24151D]/80 via-transparent to-transparent opacity-80"
                    />
                  </div>

                  <div className="p-5 sm:p-6">
                    <p className="text-xs text-[#D4AF70] mb-1.5 tabular-nums">
                      {catLabel ? `${catLabel} · ` : ''}
                      {formatDigits(photo.memoryDate, lang)}
                    </p>
                    <h3 className="font-serif text-xl sm:text-2xl text-[#F4E9E9] group-hover:text-[#E7A6B9] transition-colors">
                      {title}
                    </h3>
                    {caption && (
                      <p className="mt-2 text-sm text-[#F4E9E9]/75 line-clamp-2 leading-relaxed">
                        {caption}
                      </p>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Video Memories Subsection */}
        <div className="mt-16 pt-12 border-t border-[#D4AF70]/15">
          <div className="flex items-center justify-between gap-4 mb-7">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#E7A6B9] mb-1">
                {t.gallery.motionKicker}
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#F4E9E9]">
                {t.gallery.videoTitle}
              </h3>
            </div>
            <Film className="w-5 h-5 text-[#D4AF70]/70" />
          </div>

          {videos.length === 0 ? (
            <div className="glass-wine rounded-2xl p-10 text-center flex flex-col items-center">
              <div className="w-11 h-11 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/30 flex items-center justify-center mb-3.5">
                <Film className="w-5 h-5 text-[#E7A6B9]" strokeWidth={1.6} />
              </div>
              <p className="font-serif text-xl text-[#F4E9E9]">{t.gallery.videoEmptyTitle}</p>
              <p className="mt-1.5 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
                {t.gallery.videoEmpty}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {videos.map((video) => {
                const title = pickText(video.title, video.titleBn, lang);
                const caption = pickText(video.caption, video.captionBn, lang);
                const catLabel = resolveCategoryLabel(video);
                return (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => setActiveVideo(video)}
                    className="group text-left glass-wine rounded-2xl overflow-hidden flex flex-col sm:flex-row items-stretch hover:border-[#D4AF70]/45 transition-colors"
                  >
                    <div className="relative sm:w-52 aspect-video sm:aspect-auto shrink-0 bg-[#1B0F15] overflow-hidden">
                      <SecureImage
                        src={video.mediaUrl}
                        alt={title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-[#24151D]/45 flex items-center justify-center">
                        <span className="w-12 h-12 rounded-full bg-[#D4AF70] text-[#24151D] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="p-5 flex flex-col justify-center">
                      <p className="text-xs text-[#D4AF70] mb-1 tabular-nums">
                        {catLabel ? `${catLabel} · ` : ''}
                        {formatDigits(video.memoryDate, lang)}
                      </p>
                      <h4 className="font-serif text-xl text-[#F4E9E9] group-hover:text-[#E7A6B9] transition-colors">
                        {title}
                      </h4>
                      {caption && (
                        <p className="mt-1.5 text-sm text-[#F4E9E9]/75 line-clamp-2">
                          {caption}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Photo Lightbox */}
      <AnimatePresence>
        {currentPhoto && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#140B10]/94 backdrop-blur-lg flex flex-col justify-between p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={pickText(currentPhoto.title, currentPhoto.titleBn, lang)}
          >
            <div className="flex items-center justify-between text-xs text-[#F4E9E9]/80">
              <span className="tabular-nums tracking-wider text-[#D4AF70]">
                {formatDigits(String(lightboxIndex + 1).padStart(2, '0'), lang)} /{' '}
                {formatDigits(String(filteredPhotos.length).padStart(2, '0'), lang)} ·{' '}
                {resolveCategoryLabel(currentPhoto)}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close full-screen photo viewer"
                className="w-11 h-11 rounded-full bg-[#3B202D] border border-[#D4AF70]/35 text-[#F4E9E9] hover:text-[#D4AF70] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative flex-1 my-4 flex items-center justify-center min-h-0">
              {filteredPhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + filteredPhotos.length) %
                        filteredPhotos.length,
                    )
                  }
                  aria-label="Previous memory"
                  className="absolute left-0 sm:left-2 z-10 w-11 h-11 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 text-[#F4E9E9] hover:text-[#D4AF70] flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div className="max-h-full max-w-5xl w-full h-full flex items-center justify-center px-12">
                <SecureImage
                  src={currentPhoto.mediaUrl}
                  alt={pickText(currentPhoto.title, currentPhoto.titleBn, lang)}
                  className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-2xl"
                />
              </div>

              {filteredPhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % filteredPhotos.length)
                  }
                  aria-label="Next memory"
                  className="absolute right-0 sm:right-2 z-10 w-11 h-11 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 text-[#F4E9E9] hover:text-[#D4AF70] flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="max-w-2xl mx-auto text-center">
              <p className="text-xs text-[#D4AF70] tabular-nums mb-1">
                {formatDigits(currentPhoto.memoryDate, lang)}
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#F4E9E9]">
                {pickText(currentPhoto.title, currentPhoto.titleBn, lang)}
              </h3>
              {pickText(currentPhoto.caption, currentPhoto.captionBn, lang) && (
                <p className="mt-2 text-sm text-[#F4E9E9]/80 leading-relaxed">
                  {pickText(currentPhoto.caption, currentPhoto.captionBn, lang)}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <VideoModal
        video={activeVideo}
        categories={categories}
        onClose={() => setActiveVideo(null)}
      />
    </section>
  );
}
