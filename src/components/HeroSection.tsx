import { motion } from 'motion/react';
import { ArrowDown, Heart } from 'lucide-react';
import type { SiteSettings } from '../types/story.ts';
import { SecureImage } from './SecureMedia.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatDigits, pickText } from '../i18n/translations.ts';

interface HeroSectionProps {
  settings: SiteSettings;
}

export function HeroSection({ settings }: HeroSectionProps) {
  const { lang, t } = useLanguage();

  const p1 = pickText(settings.partnerOneName, settings.partnerOneNameBn, lang);
  const p2 = pickText(settings.partnerTwoName, settings.partnerTwoNameBn, lang);
  const coupleDisplay = p1 && p2 ? `${p1} & ${p2}` : p1 || p2;
  const siteTitle =
    pickText(settings.siteTitle, settings.siteTitleBn, lang) ||
    (lang === 'bn' ? 'আমাদের ভালোবাসার গল্প' : 'Our Love Story');
  const tagline = pickText(settings.tagline, settings.taglineBn, lang);
  const heroSubtitle = pickText(settings.heroSubtitle, settings.heroSubtitleBn, lang);
  const startYear = settings.relationshipStartDate
    ? settings.relationshipStartDate.slice(0, 4)
    : '';

  function scrollToMemories() {
    const el = document.querySelector('#memories');
    el?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section className="relative pt-10 pb-16 sm:pt-14 sm:pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8"
        >
          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF70] mb-4">
            {coupleDisplay || t.hero.sanctuaryLabel}
          </p>

          <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.25rem] font-medium leading-[1.08] tracking-tight text-[#F4E9E9]">
            {siteTitle}
          </h1>

          {tagline && (
            <p className="mt-4 font-serif italic text-2xl sm:text-3xl text-[#E7A6B9] leading-snug">
              {tagline}
            </p>
          )}

          <div className="w-20 h-px bg-[#D4AF70]/45 my-7" />

          {heroSubtitle && (
            <p className="text-base sm:text-lg leading-relaxed text-[#F4E9E9]/82 max-w-xl">
              {heroSubtitle}
            </p>
          )}

          <div className="mt-9 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={scrollToMemories}
              className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF70] to-[#C29B59] text-[#24151D] font-semibold text-sm hover:brightness-105 active:scale-[0.99] transition-all inline-flex items-center gap-2.5 shadow-[0_10px_30px_rgba(212,175,112,0.22)] whitespace-nowrap min-h-[44px]"
            >
              <span>{t.hero.exploreCta}</span>
              <ArrowDown className="w-4 h-4" />
            </button>
            <a
              href="#letters"
              className="text-sm text-[#E7A6B9] hover:text-[#F4E9E9] underline underline-offset-4 transition-colors py-2 whitespace-nowrap"
            >
              {t.hero.readLetters}
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="lg:col-span-6 relative min-h-[340px] sm:min-h-[420px] lg:min-h-[520px] rounded-2xl overflow-hidden border border-[#D4AF70]/25 shadow-2xl"
        >
          {settings.heroImageUrl ? (
            <>
              <SecureImage
                src={settings.heroImageUrl}
                alt={coupleDisplay || siteTitle}
                fallbackTitle={coupleDisplay || siteTitle}
                className="w-full h-full lg:h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#24151D]/85 via-[#24151D]/15 to-transparent"
              />
              {(coupleDisplay || startYear) && (
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <p className="font-serif italic text-lg sm:text-xl text-[#F4E9E9]">
                    {coupleDisplay || siteTitle}
                  </p>
                  {startYear && (
                    <p className="text-xs tracking-widest uppercase text-[#D4AF70] tabular-nums">
                      {t.hero.est} {formatDigits(startYear, lang)}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full min-h-[340px] sm:min-h-[420px] lg:min-h-[520px] bg-gradient-to-br from-[#3B202D] via-[#2A1620] to-[#1B0F15] flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/40 flex items-center justify-center mb-5 shadow-[0_0_30px_rgba(212,175,112,0.18)]">
                <Heart className="w-7 h-7 text-[#E7A6B9] fill-[#E7A6B9]/20" strokeWidth={1.5} />
              </div>
              <p className="font-serif text-2xl sm:text-3xl text-[#F4E9E9]">
                {t.hero.portraitEmptyTitle}
              </p>
              <p className="mt-3 text-sm text-[#F4E9E9]/70 max-w-sm leading-relaxed">
                {t.hero.portraitEmptyBody}
              </p>
              {startYear && (
                <p className="mt-5 text-xs tracking-widest uppercase text-[#D4AF70] tabular-nums">
                  {t.hero.est} {formatDigits(startYear, lang)}
                </p>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
