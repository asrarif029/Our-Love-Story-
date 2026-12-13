import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Globe, Heart, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { signInWithGoogle, setVisitorSessionToken } from '../lib/firebase.ts';
import type { AuthUser, EntranceInfo } from '../types/story.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { pickText } from '../i18n/translations.ts';

interface PrivateEntranceProps {
  entrance: EntranceInfo | null;
  loadingEntrance: boolean;
  onAuthenticated: (user: AuthUser) => void;
}

export function PrivateEntrance({
  entrance,
  loadingEntrance,
  onAuthenticated,
}: PrivateEntranceProps) {
  const { lang, setLang, t } = useLanguage();
  const [mode, setMode] = useState<'passcode' | 'google'>('passcode');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showResetHelp, setShowResetHelp] = useState(false);

  const isFirstRunPasscodeSetup =
    entrance !== null && !entrance.hasVisitorPasscode && !entrance.hasAdminAccount;

  const siteTitle = pickText(entrance?.siteTitle, entrance?.siteTitleBn, lang) || (lang === 'bn' ? 'আমাদের ভালোবাসার গল্প' : 'Our Love Story');
  const tagline = pickText(entrance?.tagline, entrance?.taglineBn, lang) || (lang === 'bn' ? 'তোমার সাথে প্রতিটি মুহূর্তই বিশেষ' : 'Every Moment With You Is Special');
  const welcomeTitle = pickText(entrance?.welcomeTitle, entrance?.welcomeTitleBn, lang) || (lang === 'bn' ? 'আমাদের নিভৃত ভুবনে স্বাগতম' : 'Welcome Home, My Love');
  const welcomeMessage = pickText(entrance?.welcomeMessage, entrance?.welcomeMessageBn, lang);

  async function handlePasscodeSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!passcode.trim()) {
      setErrorMsg(t.entrance.emptyPasscodeErr);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isFirstRunPasscodeSetup
        ? '/api/auth/bootstrap-passcode'
        : '/api/auth/passcode-login';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setErrorMsg(
          lang === 'bn'
            ? 'এই হোস্টিংয়ে পাসকোড সার্ভার উপলব্ধ নয়। অনুগ্রহ করে Google Sign-In ব্যবহার করুন।'
            : 'Passcode verification server is unavailable here. Please use Google Sign-In.',
        );
        return;
      }
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || t.entrance.reachErr);
        return;
      }

      setVisitorSessionToken(data.token);
      setPasscode('');
      onAuthenticated(data.user);
    } catch {
      setErrorMsg(t.entrance.reachErr);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const cred = await signInWithGoogle();
      onAuthenticated({
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Member',
        role: 'visitor',
        authType: 'firebase',
      });
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const message =
        code === 'auth/unauthorized-domain'
          ? t.entrance.unauthorizedDomainErr
          : code.includes('popup-closed') ||
            code.includes('cancelled-popup-request') ||
            (err instanceof Error && err.message.includes('popup-closed'))
            ? t.entrance.popupClosedErr
            : code.includes('popup-blocked')
              ? t.entrance.popupBlockedErr
              : t.entrance.googleFailErr;
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12 overflow-hidden bg-gradient-to-b from-[#1B0F15] via-[#24151D] to-[#2F1824]">
      {/* Language Switcher on Entrance Screen */}
      <div className="absolute top-5 right-5 z-20">
        <div
          role="group"
          aria-label="Language switcher"
          className="inline-flex items-center p-0.5 rounded-full bg-[#3B202D]/85 border border-[#D4AF70]/30"
        >
          <Globe className="w-3.5 h-3.5 text-[#D4AF70] ml-2 mr-1" />
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              lang === 'en' ? 'bg-[#D4AF70] text-[#24151D]' : 'text-[#F4E9E9]/75 hover:text-[#F4E9E9]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('bn')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              lang === 'bn' ? 'bg-[#D4AF70] text-[#24151D]' : 'text-[#F4E9E9]/75 hover:text-[#F4E9E9]'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full bg-[#E7A6B9]/10 blur-[120px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg glass-wine rounded-2xl p-8 sm:p-10 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center">
          <motion.div
            animate={{ scale: [1, 1.07, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-14 h-14 rounded-full bg-[#24151D]/80 border border-[#D4AF70]/40 flex items-center justify-center mb-6 shadow-[0_0_28px_rgba(231,166,185,0.2)]"
          >
            <Heart className="w-6 h-6 text-[#E7A6B9] fill-[#E7A6B9]/25" strokeWidth={1.6} />
          </motion.div>

          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF70] mb-2">
            {t.entrance.badge}
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#F4E9E9] tracking-tight">
            {siteTitle}
          </h1>

          <p className="mt-2 font-serif italic text-lg text-[#E7A6B9]">
            {tagline}
          </p>

          <div className="w-16 h-px bg-[#D4AF70]/40 my-6" />

          <h2 className="font-serif text-2xl text-[#F4E9E9]">
            {loadingEntrance ? t.entrance.preparing : welcomeTitle}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#F4E9E9]/80 max-w-md">
            {welcomeMessage}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#24151D]/85 border border-[#D4AF70]/20">
          <button
            type="button"
            onClick={() => {
              setMode('passcode');
              setErrorMsg('');
            }}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D4AF70] ${
              mode === 'passcode'
                ? 'bg-[#3B202D] text-[#F4E9E9] border border-[#D4AF70]/35'
                : 'text-[#F4E9E9]/70 hover:text-[#F4E9E9]'
            }`}
          >
            {t.entrance.passcodeTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('google');
              setErrorMsg('');
            }}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D4AF70] ${
              mode === 'google'
                ? 'bg-[#3B202D] text-[#F4E9E9] border border-[#D4AF70]/35'
                : 'text-[#F4E9E9]/70 hover:text-[#F4E9E9]'
            }`}
          >
            {t.entrance.googleTab}
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-[#24151D]/90 border border-[#E7A6B9]/45 px-4 py-3 text-sm text-[#F4E9E9]"
          >
            <span className="font-medium text-[#E7A6B9]">{t.entrance.notice} </span>
            {errorMsg}
          </div>
        )}

        {mode === 'passcode' ? (
          <form onSubmit={handlePasscodeSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="private-passcode-input"
                className="block text-xs uppercase tracking-wider text-[#F4E9E9]/75 mb-2"
              >
                {isFirstRunPasscodeSetup
                  ? t.entrance.setupPasscodeLabel
                  : t.entrance.enterPasscodeLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#D4AF70]/75 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="private-passcode-input"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={
                    isFirstRunPasscodeSetup
                      ? t.entrance.setupPlaceholder
                      : t.entrance.enterPlaceholder
                  }
                  autoComplete="current-password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#24151D]/90 border border-[#D4AF70]/25 text-[#F4E9E9] placeholder:text-[#F4E9E9]/35 focus:outline-none focus:border-[#D4AF70] transition-colors text-sm"
                />
              </div>
              {isFirstRunPasscodeSetup && (
                <p className="mt-2 text-xs text-[#E7A6B9]/85 leading-relaxed">
                  {t.entrance.firstRunHint}
                </p>
              )}
              {entrance && !entrance.hasVisitorPasscode && entrance.hasAdminAccount && (
                <p className="mt-2 text-xs text-[#E7A6B9]/85 leading-relaxed">
                  {t.entrance.noPasscodeYet}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || loadingEntrance}
              className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-[#D4AF70] to-[#C29B59] text-[#24151D] font-semibold text-sm hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2 min-h-[44px]"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {submitting
                  ? t.entrance.unlocking
                  : isFirstRunPasscodeSetup
                    ? t.entrance.savePasscodeBtn
                    : t.entrance.unlockBtn}
              </span>
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setShowResetHelp((prev) => !prev)}
                className="text-xs text-[#F4E9E9]/65 hover:text-[#E7A6B9] underline underline-offset-4 transition-colors"
              >
                {t.entrance.forgotPasscode}
              </button>
              {showResetHelp && (
                <p className="mt-2 text-xs text-[#F4E9E9]/75 leading-relaxed">
                  {t.entrance.forgotHelp}
                </p>
              )}
            </div>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-[#24151D]/70 border border-[#D4AF70]/20 p-4 text-xs text-[#F4E9E9]/80 leading-relaxed flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#D4AF70] shrink-0 mt-0.5" />
              <span>{t.entrance.googleNote}</span>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="w-full py-3 px-6 rounded-xl bg-[#F4E9E9] text-[#24151D] font-semibold text-sm hover:bg-white active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2.5 min-h-[44px]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{submitting ? t.entrance.signingIn : t.entrance.googleBtn}</span>
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
