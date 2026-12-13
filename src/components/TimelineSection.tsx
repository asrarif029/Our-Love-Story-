import { motion } from 'motion/react';
import { Heart, MapPin } from 'lucide-react';
import type { TimelineEventItem } from '../types/story.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatDigits, pickText } from '../i18n/translations.ts';

interface TimelineSectionProps {
  events: TimelineEventItem[];
}

export function TimelineSection({ events }: TimelineSectionProps) {
  const { lang, t } = useLanguage();

  return (
    <section id="timeline" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
            {t.timeline.kicker}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
            {t.timeline.title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#F4E9E9]/75 leading-relaxed">
            {t.timeline.subtitle}
          </p>
        </div>

        {events.length === 0 ? (
          <div className="glass-wine rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
              <Heart className="w-5 h-5 text-[#E7A6B9]" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-2xl text-[#F4E9E9]">{t.timeline.emptyTitle}</p>
            <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
              {t.timeline.empty}
            </p>
          </div>
        ) : (
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute left-4 md:left-1/2 md:-translate-x-px top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#D4AF70]/45 to-transparent"
            />

            <div className="space-y-10">
              {events.map((item, idx) => {
                const isLeft = idx % 2 === 0;
                const milestoneType = pickText(item.milestoneType, item.milestoneTypeBn, lang);
                const title = pickText(item.title, item.titleBn, lang);
                const description = pickText(item.description, item.descriptionBn, lang);
                const location = pickText(item.location, item.locationBn, lang);

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5 }}
                    className={`relative flex flex-col md:flex-row ${
                      isLeft ? 'md:justify-start' : 'md:justify-end'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute left-4 md:left-1/2 -translate-x-1/2 top-7 w-3 h-3 rounded-full bg-[#D4AF70] ring-4 ring-[#24151D]"
                    />

                    <div
                      className={`ml-10 md:ml-0 md:w-[calc(50%-2rem)] glass-wine rounded-2xl p-6 sm:p-7 ${
                        isLeft ? 'md:mr-auto' : 'md:ml-auto'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#D4AF70] mb-2 tabular-nums">
                        <span>{milestoneType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDigits(item.eventDate, lang)}</span>
                      </div>

                      <h3 className="font-serif text-2xl text-[#F4E9E9] leading-snug">
                        {title}
                      </h3>

                      <p className="mt-3 text-sm sm:text-[15px] text-[#F4E9E9]/82 leading-relaxed">
                        {description}
                      </p>

                      {location && (
                        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#E7A6B9]">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{location}</span>
                        </p>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
