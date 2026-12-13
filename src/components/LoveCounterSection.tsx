import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Clock } from 'lucide-react';
import type { SiteSettings } from '../types/story.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatDigits, formatReadableDate } from '../i18n/translations.ts';

interface LoveCounterSectionProps {
  settings: SiteSettings;
}

interface DurationBreakdown {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateDuration(startIso: string, now: Date): DurationBreakdown {
  const parsed = new Date(startIso);
  if (!startIso || Number.isNaN(parsed.getTime()) || parsed > now) {
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  let years = now.getFullYear() - parsed.getFullYear();
  let months = now.getMonth() - parsed.getMonth();
  let days = now.getDate() - parsed.getDate();
  let hours = now.getHours() - parsed.getHours();
  let minutes = now.getMinutes() - parsed.getMinutes();
  let seconds = now.getSeconds() - parsed.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return {
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days),
    hours: Math.max(0, hours),
    minutes: Math.max(0, minutes),
    seconds: Math.max(0, seconds),
  };
}

function getDaysUntilNextAnniversary(anniversaryIso: string, now: Date): number | null {
  if (!anniversaryIso) return null;
  const parsed = new Date(anniversaryIso);
  if (Number.isNaN(parsed.getTime())) return null;

  const currentYearTarget = new Date(
    now.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
    0,
    0,
    0,
  );
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

  if (currentYearTarget.getTime() === todayMidnight.getTime()) {
    return 0;
  }
  const next =
    currentYearTarget > todayMidnight
      ? currentYearTarget
      : new Date(now.getFullYear() + 1, parsed.getMonth(), parsed.getDate(), 0, 0, 0);

  const diffMs = next.getTime() - todayMidnight.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function LoveCounterSection({ settings }: LoveCounterSectionProps) {
  const { lang, t } = useLanguage();
  const [now, setNow] = useState<Date>(() => new Date());

  const hasStartDate = Boolean(settings.relationshipStartDate?.trim());
  const hasAnniversaryDate = Boolean(settings.anniversaryDate?.trim());
  const hasAnyDate = hasStartDate || hasAnniversaryDate;

  useEffect(() => {
    if (!hasStartDate) return;
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasStartDate]);

  const duration = useMemo(
    () => calculateDuration(settings.relationshipStartDate, now),
    [settings.relationshipStartDate, now],
  );

  const daysUntilAnniversary = useMemo(
    () => getDaysUntilNextAnniversary(settings.anniversaryDate, now),
    [settings.anniversaryDate, now],
  );

  const units = [
    { label: t.counter.units.years, value: duration.years },
    { label: t.counter.units.months, value: duration.months },
    { label: t.counter.units.days, value: duration.days },
    { label: t.counter.units.hours, value: duration.hours },
    { label: t.counter.units.minutes, value: duration.minutes },
    { label: t.counter.units.seconds, value: duration.seconds },
  ];

  return (
    <section id="counter" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
              {t.counter.kicker}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
              {t.counter.title}
            </h2>
          </div>

          {hasAnyDate && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#F4E9E9]/75">
              {hasStartDate && (
                <span>
                  {t.counter.started}{' '}
                  <strong className="text-[#F4E9E9] font-medium">
                    {formatReadableDate(settings.relationshipStartDate, lang)}
                  </strong>
                </span>
              )}
              {hasStartDate && hasAnniversaryDate && (
                <span aria-hidden="true" className="text-[#D4AF70]/50">·</span>
              )}
              {hasAnniversaryDate && (
                <span>
                  {t.counter.anniversary}{' '}
                  <strong className="text-[#E7A6B9] font-medium">
                    {formatReadableDate(settings.anniversaryDate, lang)}
                  </strong>
                </span>
              )}
              {daysUntilAnniversary !== null && (
                <>
                  <span aria-hidden="true" className="text-[#D4AF70]/50">·</span>
                  <span className="tabular-nums text-[#D4AF70]">
                    {daysUntilAnniversary === 0
                      ? t.counter.happyToday
                      : t.counter.daysUntil(formatDigits(daysUntilAnniversary, lang))}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {!hasAnyDate ? (
          <div className="glass-wine rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
              <Clock className="w-5 h-5 text-[#D4AF70]" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-2xl text-[#F4E9E9]">{t.counter.emptyTitle}</p>
            <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-lg leading-relaxed">
              {t.counter.emptyBody}
            </p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {units.map((unit) => (
              <div
                key={unit.label}
                className="glass-wine rounded-2xl p-6 text-center flex flex-col items-center justify-center"
              >
                <span className="font-serif text-4xl sm:text-5xl font-semibold text-[#F4E9E9] tabular-nums tracking-tight">
                  {formatDigits(String(unit.value).padStart(2, '0'), lang)}
                </span>
                <span className="mt-2 text-xs uppercase tracking-[0.18em] text-[#D4AF70]">
                  {unit.label}
                </span>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}
