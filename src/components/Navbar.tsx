import { Globe, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface NavbarProps {
  siteTitle: string;
  activeView: 'story' | 'admin';
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onReturnToStory: () => void;
  onLogout: () => void;
}

export function Navbar({
  siteTitle,
  activeView,
  isAdmin,
  onOpenAdmin,
  onReturnToStory,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const navLinks = [
    { href: '#memories', label: t.nav.memories },
    { href: '#timeline', label: t.nav.timeline },
    { href: '#letters', label: t.nav.letters },
    { href: '#music', label: t.nav.music },
    { href: '#future', label: t.nav.future },
  ];

  function handleNavClick(href: string) {
    setMobileOpen(false);
    if (activeView !== 'story') {
      onReturnToStory();
      setTimeout(() => {
        const el = document.querySelector(href);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <header className="sticky top-0 z-40 glass-burgundy border-b border-[#D4AF70]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            onReturnToStory();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-serif text-lg sm:text-2xl font-medium tracking-tight text-[#F4E9E9] hover:text-[#E7A6B9] transition-colors whitespace-nowrap shrink-0"
        >
          {siteTitle || 'Our Love Story'}
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm text-[#F4E9E9]/80">
          {navLinks.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => handleNavClick(link.href)}
              className="hover:text-[#D4AF70] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#D4AF70]/60"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Sign Out (no Admin button visible to visitors) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center p-0.5 rounded-full bg-[#3B202D]/85 border border-[#D4AF70]/30"
          >
            <Globe className="w-3.5 h-3.5 text-[#D4AF70] ml-2 mr-1 hidden sm:block" />
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[#D4AF70] text-[#24151D]'
                  : 'text-[#F4E9E9]/75 hover:text-[#F4E9E9]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              aria-pressed={lang === 'bn'}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                lang === 'bn'
                  ? 'bg-[#D4AF70] text-[#24151D]'
                  : 'text-[#F4E9E9]/75 hover:text-[#F4E9E9]'
              }`}
            >
              বাংলা
            </button>
          </div>

          <button
            type="button"
            onClick={activeView === 'admin' ? onReturnToStory : onLogout}
            className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-lg border border-[#D4AF70]/35 text-[#F4E9E9] text-xs font-medium hover:bg-[#3B202D] transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            {activeView === 'admin' ? t.admin.returnBtn : t.nav.signOut}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#F4E9E9] hover:bg-[#3B202D] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#D4AF70]/15 bg-[#24151D]/95 px-4 py-3 space-y-1">
          {navLinks.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => handleNavClick(link.href)}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#F4E9E9]/85 hover:bg-[#3B202D] hover:text-[#D4AF70]"
            >
              {link.label}
            </button>
          ))}
          {(isAdmin || activeView === 'admin') && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (activeView === 'admin') {
                  onReturnToStory();
                } else {
                  onOpenAdmin();
                }
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#D4AF70] hover:bg-[#3B202D]"
            >
              {activeView === 'admin' ? t.admin.returnBtn : t.admin.adminStudio}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onLogout();
            }}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#E7A6B9] hover:bg-[#3B202D]"
          >
            {t.nav.signOut}
          </button>
        </div>
      )}
    </header>
  );
}
