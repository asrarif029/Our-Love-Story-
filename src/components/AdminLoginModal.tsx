import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, Shield, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { setAdminSessionToken } from '../lib/firebase.ts';

interface AdminLoginModalProps {
  open: boolean;
  hasAdminPassword: boolean;
  hasEnvAdminPassword: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminLoginModal({
  open,
  hasAdminPassword,
  hasEnvAdminPassword,
  onClose,
  onSuccess,
}: AdminLoginModalProps) {
  const { t } = useLanguage();
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isFirstRunSetup = !hasEnvAdminPassword && !hasAdminPassword;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!password.trim()) {
      setErrorMsg(t.adminGate.passwordLabel);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isFirstRunSetup
        ? '/api/auth/bootstrap-admin-password'
        : '/api/auth/admin-login';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json()
        : { error: `Server error (${res.status}). Please try again.` };

      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed.');
        return;
      }

      setAdminSessionToken(data.token);
      setPassword('');
      onSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify password right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#140B10]/88 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.adminGate.title}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="relative w-full max-w-md glass-wine rounded-2xl p-7 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t.adminGate.cancel}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#24151D]/80 border border-[#D4AF70]/25 text-[#F4E9E9]/80 hover:text-[#D4AF70] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#24151D] border border-[#D4AF70]/40 flex items-center justify-center">
                <Shield className="w-4 h-4 text-[#D4AF70]" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF70]">
                  {t.adminGate.kicker}
                </p>
                <h2 className="font-serif text-2xl text-[#F4E9E9]">{t.adminGate.title}</h2>
              </div>
            </div>

            <p className="text-sm text-[#F4E9E9]/80 leading-relaxed mb-6">
              {isFirstRunSetup ? t.adminGate.setupSubtitle : t.adminGate.subtitle}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-[#24151D] border border-[#E7A6B9]/50 px-4 py-2.5 text-xs text-[#E7A6B9]"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="secret-admin-password"
                  className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1.5"
                >
                  {isFirstRunSetup ? t.adminGate.setupLabel : t.adminGate.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#D4AF70]/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="secret-admin-password"
                    type="password"
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.adminGate.placeholder}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#24151D] border border-[#D4AF70]/30 text-[#F4E9E9] placeholder:text-[#F4E9E9]/35 text-sm focus:outline-none focus:border-[#D4AF70]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 px-5 rounded-xl bg-[#D4AF70] text-[#24151D] font-semibold text-sm hover:brightness-105 disabled:opacity-50"
                >
                  {submitting
                    ? t.adminGate.verifying
                    : isFirstRunSetup
                      ? t.adminGate.claimBtn
                      : t.adminGate.unlockBtn}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-4 rounded-xl border border-[#D4AF70]/30 text-sm text-[#F4E9E9]/80 hover:bg-[#24151D]"
                >
                  {t.adminGate.cancel}
                </button>
              </div>
            </form>

            <p className="mt-5 text-[11px] text-[#F4E9E9]/55 leading-relaxed">
              {t.adminGate.envNote}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
