import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Gift, Heart, RotateCcw } from 'lucide-react';
import type { SiteSettings } from '../types/story.ts';
import { SecureImage } from './SecureMedia.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { pickText } from '../i18n/translations.ts';

interface SurpriseSectionProps {
  settings: SiteSettings;
}

const CELEBRATION_BURSTS = [
  { id: 1, x: -120, y: -90, rotate: -25, color: '#D4AF70' },
  { id: 2, x: 115, y: -95, rotate: 30, color: '#E7A6B9' },
  { id: 3, x: -85, y: -130, rotate: -15, color: '#F4E9E9' },
  { id: 4, x: 80, y: -135, rotate: 20, color: '#D4AF70' },
  { id: 5, x: 0, y: -150, rotate: 10, color: '#E7A6B9' },
  { id: 6, x: -145, y: -35, rotate: -40, color: '#E7A6B9' },
  { id: 7, x: 145, y: -30, rotate: 40, color: '#D4AF70' },
];

export function SurpriseSection({ settings }: SurpriseSectionProps) {
  const { lang, t } = useLanguage();
  const [opened, setOpened] = useState(false);
  const prefersReduced = useReducedMotion();

  const surpriseTitle = pickText(settings.surpriseTitle, settings.surpriseTitleBn, lang);
  const surpriseMessage = pickText(settings.surpriseMessage, settings.surpriseMessageBn, lang);
  const surpriseWishes = pickText(settings.surpriseWishes, settings.surpriseWishesBn, lang);
  const hasSurpriseContent = Boolean(
    surpriseTitle || surpriseMessage || settings.surprisePhotoUrl || surpriseWishes,
  );

  return (
    <section id="surprise" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
            {t.surprise.kicker}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
            {t.surprise.title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#F4E9E9]/75">
            {t.surprise.subtitle}
          </p>
        </div>

        <div className="relative glass-wine rounded-3xl p-8 sm:p-12 overflow-hidden">
          {!hasSurpriseContent ? (
            <div className="py-6 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
                <Gift className="w-6 h-6 text-[#D4AF70]" strokeWidth={1.6} />
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#F4E9E9]">
                {t.surprise.emptyTitle}
              </h3>
              <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
                {t.surprise.emptyBody}
              </p>
            </div>
          ) : (
          <AnimatePresence mode="wait">
            {!opened ? (
              <motion.div
                key="wrapped"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col items-center text-center py-6"
              >
                <motion.button
                  type="button"
                  onClick={() => setOpened(true)}
                  whileHover={prefersReduced ? undefined : { scale: 1.03, y: -4 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                  aria-label={t.surprise.openGift}
                  className="group relative w-52 h-52 sm:w-60 sm:h-60 rounded-3xl bg-gradient-to-br from-[#5A1E34] via-[#3B202D] to-[#24151D] border-2 border-[#D4AF70]/50 shadow-[0_24px_60px_rgba(0,0,0,0.5)] flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF70]"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-gradient-to-r from-[#C29B59] via-[#E5C58A] to-[#C29B59] opacity-85"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-5 bg-gradient-to-b from-[#C29B59] via-[#E5C58A] to-[#C29B59] opacity-85"
                  />

                  <div className="relative z-10 w-16 h-16 rounded-full bg-[#24151D] border border-[#D4AF70] flex items-center justify-center shadow-lg group-hover:shadow-[0_0_25px_rgba(212,175,112,0.45)] transition-shadow">
                    <Gift className="w-7 h-7 text-[#D4AF70]" strokeWidth={1.6} />
                  </div>
                </motion.button>

                <button
                  type="button"
                  onClick={() => setOpened(true)}
                  className="mt-8 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF70] to-[#C29B59] text-[#24151D] font-semibold text-sm hover:brightness-105 transition-all min-h-[44px]"
                >
                  {t.surprise.openGift}
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="unwrapped"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                {!prefersReduced && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-12 flex justify-center overflow-visible"
                  >
                    {CELEBRATION_BURSTS.map((p) => (
                      <motion.span
                        key={p.id}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                        animate={{
                          x: p.x,
                          y: p.y,
                          opacity: [1, 1, 0],
                          scale: [0.6, 1.2, 0.8],
                          rotate: p.rotate,
                        }}
                        transition={{ duration: 1.4, ease: 'easeOut' }}
                        style={{ color: p.color }}
                        className="absolute"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </motion.span>
                    ))}
                  </div>
                )}

                <div className="lg:col-span-5 aspect-square rounded-2xl overflow-hidden border border-[#D4AF70]/35 bg-[#1B0F15] shadow-xl">
                  <SecureImage
                    src={settings.surprisePhotoUrl}
                    alt={surpriseTitle}
                    fallbackTitle={surpriseTitle}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="lg:col-span-7 flex flex-col justify-center">
                  <p className="text-xs tracking-[0.2em] uppercase text-[#E7A6B9] mb-2">
                    {t.surprise.keepsakeKicker}
                  </p>
                  <h3 className="font-serif text-3xl sm:text-4xl text-[#F4E9E9]">
                    {surpriseTitle}
                  </h3>

                  <div className="w-16 h-px bg-[#D4AF70]/50 my-5" />

                  <p className="text-base sm:text-lg leading-relaxed text-[#F4E9E9]/88">
                    {surpriseMessage}
                  </p>

                  {surpriseWishes && (
                    <p className="mt-5 font-serif italic text-xl text-[#D4AF70] leading-relaxed">
                      &ldquo;{surpriseWishes}&rdquo;
                    </p>
                  )}

                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => setOpened(false)}
                      className="inline-flex items-center gap-2 text-xs text-[#F4E9E9]/70 hover:text-[#E7A6B9] transition-colors py-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.surprise.wrapAgain}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          )}
        </div>
      </div>
    </section>
  );
}
