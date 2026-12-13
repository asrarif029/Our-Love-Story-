import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Mail, MailOpen, X } from 'lucide-react';
import type { LoveLetterItem } from '../types/story.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { pickText } from '../i18n/translations.ts';

interface LoveLettersSectionProps {
  letters: LoveLetterItem[];
}

export function LoveLettersSection({ letters }: LoveLettersSectionProps) {
  const { lang, t } = useLanguage();
  const [openedLetter, setOpenedLetter] = useState<LoveLetterItem | null>(null);

  useEffect(() => {
    if (!openedLetter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenedLetter(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openedLetter]);

  return (
    <section id="letters" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
            {t.letters.kicker}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
            {t.letters.title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#F4E9E9]/75 leading-relaxed">
            {t.letters.subtitle}
          </p>
        </div>

        {letters.length === 0 ? (
          <div className="glass-wine rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
              <Mail className="w-5 h-5 text-[#E7A6B9]" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-2xl text-[#F4E9E9]">{t.letters.emptyTitle}</p>
            <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
              {t.letters.empty}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {letters.map((letter, idx) => {
              const promptLabel = pickText(letter.promptLabel, letter.promptLabelBn, lang);
              const title = pickText(letter.title, letter.titleBn, lang);
              const salutation = pickText(letter.salutation, letter.salutationBn, lang);
              const body = pickText(letter.body, letter.bodyBn, lang);
              const signature = pickText(letter.signature, letter.signatureBn, lang);

              return (
                <motion.button
                  key={letter.id}
                  type="button"
                  onClick={() => setOpenedLetter(letter)}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: Math.min(idx * 0.08, 0.24) }}
                  whileHover={{ y: -4 }}
                  className="group relative text-left rounded-2xl p-7 sm:p-8 bg-gradient-to-br from-[#3B202D]/85 via-[#2E1823]/90 to-[#24151D]/95 border border-[#D4AF70]/30 shadow-xl overflow-hidden focus-visible:outline-2 focus-visible:outline-[#D4AF70]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 right-0 h-20 border-b border-[#D4AF70]/15 bg-gradient-to-b from-[#D4AF70]/8 to-transparent"
                  />

                  <div className="relative flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs tracking-[0.16em] uppercase text-[#E7A6B9] mb-2">
                        {promptLabel}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[#F4E9E9] group-hover:text-[#D4AF70] transition-colors">
                        {title}
                      </h3>
                      <p className="mt-3 text-sm text-[#F4E9E9]/70 line-clamp-2 max-w-md leading-relaxed">
                        {salutation} {body}
                      </p>
                    </div>

                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#8E2B48] to-[#56172A] border border-[#D4AF70]/50 flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform">
                      <Heart className="w-5 h-5 text-[#F4E9E9] fill-[#E7A6B9]/30" strokeWidth={1.6} />
                    </div>
                  </div>

                  <div className="relative mt-6 pt-4 border-t border-[#D4AF70]/15 flex items-center justify-between text-xs text-[#D4AF70]">
                    <span className="inline-flex items-center gap-1.5">
                      <MailOpen className="w-3.5 h-3.5" />
                      <span>{t.letters.tapToOpen}</span>
                    </span>
                    <span className="font-serif italic text-sm text-[#F4E9E9]/75">
                      {signature}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {openedLetter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#140B10]/88 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={pickText(openedLetter.title, openedLetter.titleBn, lang)}
            onClick={() => setOpenedLetter(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.94, rotateX: 12 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, y: 18, scale: 0.96 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl rounded-2xl bg-[#F4E9E9] text-[#24151D] p-7 sm:p-11 shadow-2xl border border-[#D4AF70]/60 max-h-[88vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setOpenedLetter(null)}
                aria-label="Close letter"
                className="absolute top-5 right-5 w-10 h-10 rounded-full bg-[#24151D]/10 hover:bg-[#24151D]/18 text-[#24151D] flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <p className="text-xs tracking-[0.2em] uppercase text-[#7B3E54] font-semibold mb-2">
                {pickText(openedLetter.promptLabel, openedLetter.promptLabelBn, lang)}
              </p>

              <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-[#24151D] pr-10">
                {pickText(openedLetter.title, openedLetter.titleBn, lang)}
              </h3>

              <div className="w-16 h-px bg-[#D4AF70] my-6" />

              <p className="font-serif italic text-xl text-[#3B202D] mb-4">
                {pickText(openedLetter.salutation, openedLetter.salutationBn, lang)}
              </p>

              <div className="font-serif text-lg sm:text-[1.22rem] leading-[1.85] text-[#24151D]/90 whitespace-pre-line">
                {pickText(openedLetter.body, openedLetter.bodyBn, lang)}
              </div>

              <div className="mt-8 pt-6 border-t border-[#24151D]/15 flex items-center justify-between">
                <span className="font-serif italic text-xl text-[#3B202D]">
                  {pickText(openedLetter.signature, openedLetter.signatureBn, lang)}
                </span>
                <Heart className="w-5 h-5 text-[#8E2B48] fill-[#8E2B48]/25" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
