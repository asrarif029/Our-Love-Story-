import { useRef } from 'react';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import type { SiteSettings } from '../types/story.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { pickText } from '../i18n/translations.ts';

interface FinalMessageSectionProps {
  settings: SiteSettings;
  onSecretAdminTrigger: () => void;
  onLogout: () => void;
}

export function FinalMessageSection({
  settings,
  onSecretAdminTrigger,
  onLogout,
}: FinalMessageSectionProps) {
  const { lang, t } = useLanguage();
  const tapTimestampsRef = useRef<number[]>([]);

  const siteTitle =
    pickText(settings.siteTitle, settings.siteTitleBn, lang) ||
    (lang === 'bn' ? 'আমাদের ভালোবাসার গল্প' : 'Our Love Story');
  const p1 = pickText(settings.partnerOneName, settings.partnerOneNameBn, lang);
  const p2 = pickText(settings.partnerTwoName, settings.partnerTwoNameBn, lang);
  const coupleDisplay = p1 && p2 ? `${p1} & ${p2}` : p1 || p2;
  const finalTitle = pickText(settings.finalTitle, settings.finalTitleBn, lang);
  const finalMessage = pickText(settings.finalMessage, settings.finalMessageBn, lang);
  const finalWishes = pickText(settings.finalWishes, settings.finalWishesBn, lang);

  // Discreet 3-tap / triple-click within 2 seconds triggers the hidden Admin Login
  function handleDiscreetTap() {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((ts) => now - ts <= 2000);
    recent.push(now);
    tapTimestampsRef.current = recent;
    if (recent.length >= 3) {
      tapTimestampsRef.current = [];
      onSecretAdminTrigger();
    }
  }

  return (
    <>
      <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15 bg-gradient-to-b from-transparent to-[#1B0F15]/85">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl mx-auto text-center"
        >
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="w-12 h-12 rounded-full bg-[#3B202D] border border-[#D4AF70]/45 flex items-center justify-center mx-auto mb-6"
          >
            <Heart className="w-5 h-5 text-[#E7A6B9] fill-[#E7A6B9]/30" strokeWidth={1.6} />
          </motion.div>

          {coupleDisplay && (
            <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF70] mb-3">
              {coupleDisplay}
            </p>
          )}

          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium text-[#F4E9E9]">
            {finalTitle || t.final.emptyTitle}
          </h2>

          <div className="w-20 h-px bg-[#D4AF70]/45 mx-auto my-8" />

          <p className="font-serif text-xl sm:text-2xl leading-relaxed text-[#F4E9E9]/90">
            {finalMessage || t.final.emptyMessage}
          </p>

          {finalWishes && (
            <p className="mt-6 font-serif italic text-2xl text-[#E7A6B9]">
              {finalWishes}
            </p>
          )}
        </motion.div>
      </section>

      <footer className="border-t border-[#D4AF70]/15 bg-[#1B0F15] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F4E9E9]/65">
          <div className="flex items-center gap-2">
            <Heart className="w-3.5 h-3.5 text-[#E7A6B9] fill-[#E7A6B9]/30" />
            <span>
              {siteTitle}
              {coupleDisplay ? ` · ${coupleDisplay}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <a href="#memories" className="hover:text-[#D4AF70] transition-colors">
              {t.final.memories}
            </a>
            <a href="#letters" className="hover:text-[#D4AF70] transition-colors">
              {t.final.letters}
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="hover:text-[#E7A6B9] transition-colors"
            >
              {t.final.signOut}
            </button>
          </div>
        </div>

        {/* Discreet signature at the very bottom — triple-tap within 2s opens secret Admin Login */}
        <div className="max-w-7xl mx-auto mt-6 pt-4 border-t border-[#D4AF70]/10 text-center">
          <button
            type="button"
            onClick={handleDiscreetTap}
            className="inline-block py-2 px-4 text-[11px] text-[#F4E9E9]/45 select-none cursor-default touch-manipulation"
          >
            {t.final.signature}
          </button>
        </div>
      </footer>
    </>
  );
}
