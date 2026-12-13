import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Circle, Sparkles } from 'lucide-react';
import type { FutureItem } from '../types/story.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { pickText } from '../i18n/translations.ts';

interface FutureSectionProps {
  items: FutureItem[];
}

export function FutureSection({ items }: FutureSectionProps) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<'all' | FutureItem['sectionType']>('all');

  const sectionTabs: Array<{ key: 'all' | FutureItem['sectionType']; label: string }> = [
    { key: 'all', label: t.future.tabs.all },
    { key: 'dream', label: t.future.tabs.dream },
    { key: 'place', label: t.future.tabs.place },
    { key: 'wishlist', label: t.future.tabs.wishlist },
    { key: 'promise', label: t.future.tabs.promise },
  ];

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.sectionType === filter);
  }, [items, filter]);

  return (
    <section id="future" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
              {t.future.kicker}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
              {t.future.title}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter future plans"
            className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#3B202D]/55 border border-[#D4AF70]/20"
          >
            {sectionTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  filter === tab.key
                    ? 'bg-[#D4AF70] text-[#24151D]'
                    : 'text-[#F4E9E9]/75 hover:text-[#F4E9E9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="glass-wine rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5 text-[#D4AF70]" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-2xl text-[#F4E9E9]">{t.future.emptyTitle}</p>
            <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
              {t.future.empty}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((item, idx) => {
              const title = pickText(item.title, item.titleBn, lang);
              const description = pickText(item.description, item.descriptionBn, lang);
              const targetDate = pickText(item.targetDate, item.targetDateBn, lang);

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.2) }}
                  className="glass-wine rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 text-xs text-[#D4AF70] mb-2">
                      <span>
                        {t.future.types[item.sectionType]}
                        {targetDate ? ` · ${targetDate}` : ''}
                      </span>

                      {item.sectionType === 'wishlist' && (
                        <span className="inline-flex items-center gap-1.5 text-[#E7A6B9]">
                          {item.isFulfilled ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF70]" />
                              <span>{t.future.fulfilled}</span>
                            </>
                          ) : (
                            <>
                              <Circle className="w-3.5 h-3.5" />
                              <span>{t.future.upcoming}</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-2xl text-[#F4E9E9]">{title}</h3>
                    {description && (
                      <p className="mt-2.5 text-sm sm:text-[15px] text-[#F4E9E9]/80 leading-relaxed">
                        {description}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
